import { useLayoutEffect, useState } from 'preact/hooks';
import { GAME_STARS } from '../../content/rewards';
import { TEXT } from '../../content/text.it';
import type { BoxStyle, GooseState } from '../../data/model';
import { useStore } from '../../data/store-context';
import { Hint } from '../../ui/Hint';
import { useIdleHint } from '../../ui/use-idle-hint';
import { useTimeout, useVisibleTimeout } from '../../ui/use-timeout';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { Die } from '../shared/Die';
import { rollDie } from '../shared/die-roll';
import { useGameGuards, useShownSound } from '../shared/game-hooks';
import { GameFrame } from '../shared/GameFrame';
import { GameOver } from '../shared/GameOver';
import type { Random } from '../shared/random';
import { saveRematch, saveTurn, type TurnConflict } from '../shared/saved-games';
import { gameResult, seatName } from '../shared/seats';
import { TurnRow } from '../shared/TurnRow';
import { GooseBoard } from './GooseBoard';
import { createGoose, passTurn, playTurn, type GooseMove, type Leg } from './rules';

const LANDED_MS = 500;
const RESTING_WAIT_MS = 1200;
const BOT_WAIT_MS = 900;
const FIRST_FACE = 6;

type Stage = { name: 'waiting' } | { name: 'over' } | { name: 'landed'; move: GooseMove };

const stageOf = (game: GooseState): Stage => ({ name: game.winner === null ? 'waiting' : 'over' });
const endOf = (leg: Leg) => leg.path.at(-1);

type GooseScreenProps = {
  ownerId: string;
  boxStyle: BoxStyle;
  initial: GooseState;
  onLeave(): void;
  random?: Random;
};

/**
 * A game of the goose from the saved state on. Every turn, a skipped one too, is saved before it is shown, a resting
 * seat passes by itself, and the game stays on screen after its last turn has removed the saved one. `onLeave` is
 * called at most once.
 */
export function GooseScreen({ ownerId, boxStyle, initial, onLeave, random = Math.random }: GooseScreenProps) {
  const store = useStore();
  const [game, setGame] = useState(initial);
  const [stage, setStage] = useState<Stage>(() => stageOf(initial));
  const [face, setFace] = useState(FIRST_FACE);
  const [message, setMessage] = useState('');
  const { isBusy, hasLeft, leaveOnce } = useGameGuards(onLeave);
  const playSound = useShownSound();
  const view = stage.name === 'over' ? 'over' : 'play';
  const focusTarget = useViewFocus(view);
  const isLeftoverTap = useTapSettle(view);
  const isResting = stage.name === 'waiting' && game.resting[game.turn];
  const isBotTurn = stage.name === 'waiting' && !isResting && game.seats[game.turn].kind === 'bot';
  const isPersonTurn = stage.name === 'waiting' && !isResting && !isBotTurn;
  const isHintShown = useIdleHint(isPersonTurn);
  const activeSeat = stage.name === 'landed' ? stage.move.seat : game.turn;
  const nameOf = (seat: number, state = game) => seatName(state.seats, seat, store.get().profiles);

  function stateNews(state: GooseState): string {
    return state.winner === null
      ? TEXT.nextPlayer(nameOf(state.turn, state))
      : `${gameResult(state.seats, [state.winner], store.get().profiles)} ${TEXT.starsWon(GAME_STARS.goose[state.size])}`;
  }

  function show(state: GooseState) {
    setGame(state);
    setMessage(stateNews(state));
    setStage(stageOf(state));
  }

  function takeOver({ saved }: TurnConflict<'goose'>) {
    if (saved) show(saved);
    else leaveOnce();
  }

  function turnNews({ seat, roll, legs }: GooseMove): string {
    const news = [TEXT.turnResult(nameOf(seat), roll, endOf(legs[0]) ?? game.positions[seat])];
    legs.forEach(({ special }, index) => {
      if (!special) return;
      news.push(...TEXT.gooseSpecial(special, roll));
      if (special.kind === 'goose') news.push(TEXT.arrivesAt(endOf(legs[index + 1])!));
    });
    news.push(stateNews(game));
    return news.join(' ');
  }

  function endTurn(move: GooseMove) {
    isBusy.current = false;
    setMessage(turnNews(move));
    setStage(stageOf(game));
    if (game.winner !== null) playSound('applause');
  }

  function roll() {
    if (isBusy.current || hasLeft.current || stage.name !== 'waiting' || isResting) return;
    const value = rollDie(random);
    const { state: next, move } = playTurn(game, value);
    const conflict = saveTurn(store, ownerId, 'goose', game, next);
    if (conflict) {
      takeOver(conflict);
      return;
    }
    isBusy.current = true;
    setGame(next);
    setFace(value);
    playSound('die');
    playSound('step');
    setStage({ name: 'landed', move });
  }

  function skipRestingSeat() {
    if (hasLeft.current || !isResting) return;
    const next = passTurn(game);
    const conflict = saveTurn(store, ownerId, 'goose', game, next);
    if (conflict) {
      takeOver(conflict);
      return;
    }
    setGame(next);
    setMessage(`${TEXT.restsTurn(nameOf(game.turn))} ${stateNews(next)}`);
    setStage(stageOf(next));
  }

  function tapDie() {
    if (!isBotTurn && !isLeftoverTap()) roll();
  }

  function replay() {
    if (hasLeft.current || isLeftoverTap()) return;
    const next = createGoose(game.size, game.seats);
    const conflict = saveRematch(store, ownerId, 'goose', game, next);
    if (conflict) {
      takeOver(conflict);
      return;
    }
    setFace(FIRST_FACE);
    show(next);
  }

  function leave() {
    if (!isLeftoverTap()) leaveOnce();
  }

  useLayoutEffect(() => {
    setMessage(stateNews(game));
  }, []);

  useTimeout(() => stage.name === 'landed' && endTurn(stage.move), stage.name === 'landed' ? LANDED_MS : null, stage);
  useVisibleTimeout(skipRestingSeat, isResting ? RESTING_WAIT_MS : null, stage);
  useVisibleTimeout(roll, isBotTurn ? BOT_WAIT_MS : null, stage);

  return (
    <GameFrame
      boxStyle={boxStyle}
      title={TEXT.gooseName}
      focusTarget={focusTarget}
      message={message}
      onLeave={leave}
      isLeftoverTap={isLeftoverTap}
      hasHome={view === 'play'}
    >
      {stage.name === 'over' ? (
        <GameOver
          picture="pawn"
          seats={game.seats}
          winners={game.winner === null ? [] : [game.winner]}
          stars={GAME_STARS.goose[game.size]}
          onReplay={replay}
          onLeave={leave}
        />
      ) : (
        <>
          <div class="game-board-area">
            <GooseBoard
              size={game.size}
              seats={game.seats}
              positions={game.positions}
              restingSeats={game.resting}
              arrivedSeat={stage.name === 'landed' ? stage.move.seat : undefined}
            />
          </div>
          <div class="game-side">
            <TurnRow seats={game.seats} activeSeat={activeSeat} picture="pawn" resting={game.resting} />
            <div class="die-place">
              <Die face={face} isUsable={isPersonTurn} isRolling={false} onRoll={tapDie} />
              {isHintShown && <Hint />}
            </div>
          </div>
        </>
      )}
    </GameFrame>
  );
}
