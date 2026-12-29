import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';
import { GAME_STARS } from '../../content/rewards';
import { ITEM_NAMES, TEXT } from '../../content/text.it';
import type { BoxStyle, MemoryState } from '../../data/model';
import { useStore } from '../../data/store-context';
import { useIdleHint } from '../../ui/use-idle-hint';
import { useTimeout, useVisibleTimeout } from '../../ui/use-timeout';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { useGameGuards, useShownSound } from '../shared/game-hooks';
import { GameFrame } from '../shared/GameFrame';
import { GameOver } from '../shared/GameOver';
import type { Random } from '../shared/random';
import { saveRematch, saveTurn, type TurnConflict } from '../shared/saved-games';
import { gameResult, seatName } from '../shared/seats';
import { TurnRow } from '../shared/TurnRow';
import { MemoryCard } from './MemoryCard';
import { createMemory, flipCard, hideMismatch, isMemoryFinished, memoryWinners } from './rules';
import { useMemoryGrid } from './use-memory-grid';
import './memory-screen.css';

const TURN_BACK_MS = 1500;
const LAST_PAIR_MS = 900;

type MemoryScreenProps = {
  ownerId: string;
  boxStyle: BoxStyle;
  initial: MemoryState;
  party: ComponentChildren;
  onCelebrate(): void;
  onLeave(): void;
  random?: Random;
};

/**
 * A game of Memory from the saved state on. Every change is saved at once, and the game stays on screen after its last
 * pair has removed the saved one. `onLeave` is called at most once.
 */
export function MemoryScreen(props: MemoryScreenProps) {
  const { ownerId, boxStyle, initial, party, onCelebrate, onLeave, random = Math.random } = props;
  const store = useStore();
  const [game, setGame] = useState(initial);
  const [isOver, setIsOver] = useState(() => isMemoryFinished(initial));
  const [message, setMessage] = useState('');
  const { hasLeft, leaveOnce } = useGameGuards(onLeave);
  const playSound = useShownSound();
  const view = party ? 'party' : isOver ? 'over' : 'play';
  const focusTarget = useViewFocus(view);
  const isLeftoverTap = useTapSettle(view);
  const { columns, rows } = useMemoryGrid(game.size);
  const isFinished = isMemoryFinished(game);
  const isMismatch = game.faceUp.length === 2;
  const canFlip = !isFinished && !isMismatch;
  const isHintShown = useIdleHint(canFlip);
  const nameOf = (seat: number, state = game) => seatName(state.seats, seat, store.get().profiles);
  const isCovered = (index: number) => game.matchedBy[index] === null && !game.faceUp.includes(index);
  const hintedCard = isHintShown ? game.cards.findIndex((_, index) => isCovered(index)) : -1;

  function show(state: MemoryState) {
    setGame(state);
    setIsOver(false);
    setMessage(TEXT.nextPlayer(nameOf(state.turn, state)));
  }

  function takeOver({ saved }: TurnConflict<'memory'>) {
    if (saved) show(saved);
    else leaveOnce();
  }

  function write(next: MemoryState): boolean {
    const conflict = saveTurn(store, ownerId, 'memory', game, next);
    if (conflict) takeOver(conflict);
    else setGame(next);
    return !conflict;
  }

  function flip(index: number) {
    if (hasLeft.current || isLeftoverTap()) return;
    const next = flipCard(game, index);
    if (next === game || !write(next)) return;
    playSound('flip');
    const news = [TEXT.turnedCard(ITEM_NAMES[game.cards[index]])];
    if (next.matchedBy[index] !== null) {
      playSound('pop');
      news.push(TEXT.pairFound);
      if (!isMemoryFinished(next)) news.push(TEXT.playsAgain(nameOf(next.turn)));
    }
    setMessage(news.join(' '));
  }

  function turnBack() {
    const next = hideMismatch(game);
    if (write(next)) setMessage(TEXT.nextPlayer(nameOf(next.turn)));
  }

  function endGame() {
    const result = gameResult(game.seats, memoryWinners(game), store.get().profiles);
    playSound('applause');
    setMessage(`${result} ${TEXT.starsWon(GAME_STARS.memory[game.size])}`);
    setIsOver(true);
  }

  function replay() {
    if (hasLeft.current || isLeftoverTap()) return;
    const next = createMemory(game.size, game.seats, random);
    const conflict = saveRematch(store, ownerId, 'memory', game, next);
    if (conflict) takeOver(conflict);
    else show(next);
  }

  function leave() {
    if (!isLeftoverTap()) leaveOnce();
  }

  function celebrate() {
    if (!isLeftoverTap()) onCelebrate();
  }

  function cardLabel(index: number): string {
    if (isCovered(index)) return TEXT.coveredCard(Math.floor(index / columns) + 1, (index % columns) + 1);
    const item = ITEM_NAMES[game.cards[index]];
    const finder = game.matchedBy[index];
    return finder === null || game.seats.length === 1 ? item : TEXT.foundCard(item, nameOf(finder));
  }

  useLayoutEffect(() => {
    setMessage(TEXT.nextPlayer(nameOf(game.turn)));
  }, []);

  useVisibleTimeout(turnBack, isMismatch ? TURN_BACK_MS : null, game);
  useTimeout(endGame, isFinished && !isOver ? LAST_PAIR_MS : null, game);

  return (
    <GameFrame
      boxStyle={boxStyle}
      title={TEXT.memoryName}
      focusTarget={focusTarget}
      message={message}
      onLeave={leave}
      isLeftoverTap={isLeftoverTap}
      hasHome={view === 'play'}
      party={party}
    >
      {isOver ? (
        <GameOver
          ownerId={ownerId}
          picture="avatar"
          seats={game.seats}
          winners={memoryWinners(game)}
          stars={GAME_STARS.memory[game.size]}
          onReplay={replay}
          onLeave={leave}
          onCelebrate={celebrate}
        />
      ) : (
        <>
          <div class="game-board-area">
            <div class="memory-grid" style={{ '--columns': columns, '--rows': rows }}>
              {game.cards.map((item, index) => {
                const finder = game.matchedBy[index];
                return (
                  <MemoryCard
                    key={index}
                    item={isCovered(index) ? null : item}
                    finder={game.seats.length > 1 ? finder : null}
                    label={cardLabel(index)}
                    isFound={finder !== null}
                    isUsable={canFlip && isCovered(index)}
                    isHinted={index === hintedCard}
                    onFlip={() => flip(index)}
                  />
                );
              })}
            </div>
          </div>
          <div class="game-side">
            <TurnRow seats={game.seats} activeSeat={game.turn} picture="avatar" />
          </div>
        </>
      )}
    </GameFrame>
  );
}
