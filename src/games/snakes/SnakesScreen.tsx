import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { useSound } from '../../audio/sound-context';
import type { SoundId } from '../../audio/synth';
import { TEXT } from '../../content/text.it';
import type { BoxStyle, SnakesState } from '../../data/model';
import { useAppData, useStore } from '../../data/store-context';
import { Hint } from '../../ui/Hint';
import { useIdleHint } from '../../ui/use-idle-hint';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { GameFrame } from '../shared/GameFrame';
import { GameOver } from '../shared/GameOver';
import { saveGame } from '../shared/saved-games';
import { SeatPawn } from '../shared/SeatPawn';
import { seatName } from '../shared/seats';
import { Die } from './Die';
import { createSnakes, playTurn, rollDie, type Move, type Random } from './rules';
import { SnakesBoard, type PawnMotion } from './SnakesBoard';
import '../../screens/screens.css';
import './snakes-screen.css';

const ROLL_MS = 500;
const STEP_MS = 250;
const LADDER_MS = 700;
const SNAKE_MS = 900;
const LANDED_MS = 500;
const BOT_WAIT_MS = 900;
const FIRST_FACE = 6;

type Moving = { move: Move; from: number };

type MovingStage =
  | ({ name: 'rolling' | 'jumping' | 'landed' } & Moving)
  | ({ name: 'walking'; index: number } & Moving);

type Stage = { name: 'waiting' } | { name: 'over' } | MovingStage;

function jumpDuration(move: Move): number {
  return move.jump?.kind === 'ladder' ? LADDER_MS : SNAKE_MS;
}

function stageDuration(stage: MovingStage): number {
  if (stage.name === 'rolling') return ROLL_MS;
  if (stage.name === 'walking') return STEP_MS;
  return stage.name === 'jumping' ? jumpDuration(stage.move) : LANDED_MS;
}

function pawnMotion(stage: Stage): PawnMotion | undefined {
  if (stage.name === 'rolling' || stage.name === 'walking') return { seat: stage.move.seat, durationMs: STEP_MS };
  if (stage.name !== 'jumping') return undefined;
  const { seat, jump } = stage.move;
  const snake = jump?.kind === 'snake' ? { head: jump.from, tail: jump.to } : undefined;
  return { seat, durationMs: jumpDuration(stage.move), snake };
}

function shownPositions(positions: number[], stage: Stage): number[] {
  if (stage.name !== 'rolling' && stage.name !== 'walking') return positions;
  const cell = stage.name === 'walking' ? stage.move.path[stage.index] : stage.from;
  return positions.map((position, seat) => (seat === stage.move.seat ? cell : position));
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

const isPageShown = () => document.visibilityState === 'visible';

function usePageVisibility(): boolean {
  const [isVisible, setIsVisible] = useState(isPageShown);

  useLayoutEffect(() => {
    const update = () => setIsVisible(isPageShown());
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);

  return isVisible;
}

type SnakesScreenProps = {
  ownerId: string;
  boxStyle: BoxStyle;
  initial: SnakesState;
  onLeave(): void;
  random?: Random;
};

/**
 * A game of Snakes and Ladders from the saved state on. Every turn is saved before the pawn moves, and the game
 * stays on screen after its last turn has removed the saved one. `onLeave` is called at most once.
 */
export function SnakesScreen({ ownerId, boxStyle, initial, onLeave, random = Math.random }: SnakesScreenProps) {
  const store = useStore();
  const { profiles } = useAppData();
  const sound = useSound();
  const [game, setGame] = useState(initial);
  const [stage, setStage] = useState<Stage>(() => ({ name: initial.winner === null ? 'waiting' : 'over' }));
  const [face, setFace] = useState(FIRST_FACE);
  const [message, setMessage] = useState('');
  const isBusy = useRef(false);
  const hasLeft = useRef(false);
  const isPageVisible = usePageVisibility();
  const view = stage.name === 'over' ? 'over' : 'play';
  const focusTarget = useViewFocus(view);
  const isLeftoverTap = useTapSettle(view);
  const isBotTurn = stage.name === 'waiting' && game.seats[game.turn].kind === 'bot';
  const isPersonTurn = stage.name === 'waiting' && !isBotTurn;
  const isHintShown = useIdleHint(isPersonTurn);
  const activeSeat = 'move' in stage ? stage.move.seat : game.turn;
  const nameOf = (seat: number) => seatName(game.seats, seat, profiles);

  function playSound(id: SoundId) {
    if (isPageShown()) sound.play(id);
  }

  function walk({ move, from }: Moving, index: number) {
    playSound('step');
    setStage({ name: 'walking', index, move, from });
  }

  function endWalk({ move, from }: Moving) {
    setStage({ name: move.jump ? 'jumping' : 'landed', move, from });
  }

  function turnNews({ move, from }: Moving): string {
    const landing = move.path.at(-1) ?? from;
    const news = [TEXT.turnResult(nameOf(move.seat), move.roll, landing)];
    if (move.jump) news.push(TEXT[move.jump.kind === 'ladder' ? 'ladderJump' : 'snakeJump'](move.jump.to));
    news.push(game.winner === null ? TEXT.nextPlayer(nameOf(game.turn)) : TEXT.winnerNews(nameOf(game.winner)));
    return news.join(' ');
  }

  function endTurn(moving: Moving) {
    isBusy.current = false;
    setMessage(turnNews(moving));
    if (game.winner === null) {
      setStage({ name: 'waiting' });
      return;
    }
    playSound('applause');
    setStage({ name: 'over' });
  }

  function advance() {
    if (stage.name === 'rolling') {
      if (stage.move.path.length > 0) walk(stage, 0);
      else endWalk(stage);
    } else if (stage.name === 'walking') {
      if (stage.index + 1 < stage.move.path.length) walk(stage, stage.index + 1);
      else endWalk(stage);
    } else if (stage.name === 'jumping') {
      setStage({ ...stage, name: 'landed' });
    } else if (stage.name === 'landed') {
      endTurn(stage);
    }
  }

  function roll() {
    if (isBusy.current || hasLeft.current || stage.name !== 'waiting') return;
    isBusy.current = true;
    const value = rollDie(random);
    const { state: next, move } = playTurn(game, value);
    store.update((data) => saveGame(data, ownerId, 'snakes', next.winner === null ? next : null));
    setGame(next);
    setFace(value);
    playSound('die');
    const moving = { move, from: game.positions[move.seat] };
    if (!prefersReducedMotion()) {
      setStage({ name: 'rolling', ...moving });
      return;
    }
    playSound('step');
    setStage({ name: 'landed', ...moving });
  }

  function tapDie() {
    if (!isBotTurn && !isLeftoverTap()) roll();
  }

  function replay() {
    if (hasLeft.current || isLeftoverTap()) return;
    const next = createSnakes(game.size, game.seats);
    store.update((data) => saveGame(data, ownerId, 'snakes', next));
    setGame(next);
    setFace(FIRST_FACE);
    setMessage(TEXT.nextPlayer(nameOf(next.turn)));
    setStage({ name: 'waiting' });
  }

  function leave() {
    if (hasLeft.current || isLeftoverTap()) return;
    hasLeft.current = true;
    onLeave();
  }

  useLayoutEffect(() => {
    setMessage(game.winner === null ? TEXT.nextPlayer(nameOf(game.turn)) : TEXT.winnerNews(nameOf(game.winner)));
  }, []);

  useLayoutEffect(() => {
    if (stage.name === 'waiting' || stage.name === 'over') return;
    const timer = setTimeout(advance, stageDuration(stage));
    return () => clearTimeout(timer);
  }, [stage]);

  useLayoutEffect(() => {
    if (!isBotTurn || !isPageVisible) return;
    const timer = setTimeout(roll, BOT_WAIT_MS);
    return () => clearTimeout(timer);
  }, [stage, isPageVisible]);

  return (
    <main class="screen game-screen" data-box-style={boxStyle}>
      <h1 ref={focusTarget} class="visually-hidden" tabIndex={-1}>
        {TEXT.snakesName}
      </h1>
      <p class="visually-hidden" aria-live="polite">
        {message}
      </p>
      <GameFrame boxStyle={boxStyle} onLeave={leave} isLeftoverTap={isLeftoverTap} hasHome={view === 'play'}>
        {stage.name === 'over' ? (
          <GameOver
            seats={game.seats}
            winners={game.winner === null ? [] : [game.winner]}
            onReplay={replay}
            onLeave={leave}
          />
        ) : (
          <>
            <div class="game-board-area">
              <SnakesBoard
                size={game.size}
                seats={game.seats}
                positions={shownPositions(game.positions, stage)}
                motion={pawnMotion(stage)}
                arrivedSeat={stage.name === 'landed' ? stage.move.seat : undefined}
                numbered
              />
            </div>
            <div class="game-side">
              <ul class="turn-row">
                {game.seats.map((seat, index) => (
                  <li key={index} aria-current={index === activeSeat ? 'true' : undefined}>
                    <span role="img" aria-label={nameOf(index)}>
                      <SeatPawn seat={seat} index={index} active={index === activeSeat} />
                    </span>
                  </li>
                ))}
              </ul>
              <div class="die-place">
                <Die face={face} isUsable={isPersonTurn} isRolling={stage.name === 'rolling'} onRoll={tapDie} />
                {isHintShown && <Hint />}
              </div>
            </div>
          </>
        )}
      </GameFrame>
    </main>
  );
}
