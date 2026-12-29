import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { GAME_STARS } from '../../content/rewards';
import { TEXT } from '../../content/text.it';
import type { BoxStyle, GooseState } from '../../data/model';
import { useStore } from '../../data/store-context';
import { Hint } from '../../ui/Hint';
import { prefersReducedMotion } from '../../ui/reduced-motion';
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
import { SpecialCard } from './SpecialCard';

const ROLL_MS = 500;
const STEP_MS = 250;
const JUMP_MS = 700;
const CARD_MS = 2000;
const GOOSE_CARD_MS = 1200;
const LANDED_MS = 500;
const RESTING_WAIT_MS = 1200;
const BOT_WAIT_MS = 900;
const FIRST_FACE = 6;

type MovingStage = {
  name: 'rolling' | 'walking' | 'jumping' | 'showing' | 'landed';
  move: GooseMove;
  leg: number;
  step: number;
  cell: number;
};

type Stage = { name: 'waiting' } | { name: 'over' } | MovingStage;

function stageDuration({ name, move, leg }: MovingStage): number {
  if (name === 'rolling') return ROLL_MS;
  if (name === 'walking') return STEP_MS;
  if (name === 'jumping') return JUMP_MS;
  if (name === 'landed') return LANDED_MS;
  return move.legs[leg].special?.kind === 'goose' ? GOOSE_CARD_MS : CARD_MS;
}

const stageOf = (game: GooseState): Stage => ({ name: game.winner === null ? 'waiting' : 'over' });
const endOf = (leg: Leg) => leg.path.at(-1);

type GooseScreenProps = {
  ownerId: string;
  boxStyle: BoxStyle;
  initial: GooseState;
  party: ComponentChildren;
  onCelebrate(): void;
  onLeave(): void;
  random?: Random;
};

/**
 * A game of the goose from the saved state on. Every turn, a skipped one too, is saved before it is shown. The pawn
 * walks and jumps leg by leg, with the picture of each special cell it stops on, which a tap closes early. A resting
 * seat passes by itself, and the game stays on screen after its last turn has removed the saved one. `onLeave` is
 * called at most once.
 */
export function GooseScreen(props: GooseScreenProps) {
  const { ownerId, boxStyle, initial, party, onCelebrate, onLeave, random = Math.random } = props;
  const store = useStore();
  const [game, setGame] = useState(initial);
  const [stage, setStage] = useState<Stage>(() => stageOf(initial));
  const [face, setFace] = useState(FIRST_FACE);
  const [message, setMessage] = useState('');
  const { isBusy, hasLeft, leaveOnce } = useGameGuards(onLeave);
  const playSound = useShownSound();
  const advancedStage = useRef<MovingStage | null>(null);
  const moving = 'move' in stage ? stage : undefined;
  const view = party ? 'party' : stage.name === 'over' ? 'over' : 'play';
  const focusTarget = useViewFocus(view);
  const isLeftoverTap = useTapSettle(view);
  const isResting = stage.name === 'waiting' && game.resting[game.turn];
  const isBotTurn = stage.name === 'waiting' && !isResting && game.seats[game.turn].kind === 'bot';
  const isPersonTurn = stage.name === 'waiting' && !isResting && !isBotTurn;
  const isHintShown = useIdleHint(isPersonTurn);
  const activeSeat = moving ? moving.move.seat : game.turn;
  const shownPositions = moving
    ? game.positions.map((position, seat) => (seat === moving.move.seat ? moving.cell : position))
    : game.positions;
  const shownResting = moving
    ? game.resting.map((isSeatResting, seat) => isSeatResting && seat !== moving.move.seat)
    : game.resting;
  const nameOf = (seat: number, state = game) => seatName(state.seats, seat, store.get().profiles);

  function stateNews(state: GooseState): string {
    if (state.winner !== null) {
      return `${gameResult(state.seats, [state.winner], store.get().profiles)} ${TEXT.starsWon(GAME_STARS.goose[state.size])}`;
    }
    const turnText = state.resting[state.turn] ? TEXT.restsTurn : TEXT.nextPlayer;
    return turnText(nameOf(state.turn, state));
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

  function walk(current: MovingStage, step: number) {
    playSound('step');
    setStage({ ...current, name: 'walking', step, cell: current.move.legs[current.leg].path[step] });
  }

  function startLeg(current: MovingStage, leg: number) {
    const next = current.move.legs[leg];
    if (!next) {
      setStage({ ...current, name: 'landed' });
    } else if (prefersReducedMotion() || next.path.length === 0) {
      if (!next.isJump) playSound('step');
      finishLeg({ ...current, leg });
    } else if (next.isJump) {
      setStage({ ...current, name: 'jumping', leg, cell: next.path[0] });
    } else {
      walk({ ...current, leg }, 0);
    }
  }

  function finishLeg(current: MovingStage) {
    const leg = current.move.legs[current.leg];
    const ended = { ...current, cell: endOf(leg) ?? current.cell };
    if (!leg.special) {
      startLeg(ended, ended.leg + 1);
      return;
    }
    playSound('pop');
    setStage({ ...ended, name: 'showing' });
  }

  function advance(from: MovingStage) {
    if (hasLeft.current || advancedStage.current === from) return;
    advancedStage.current = from;
    if (from.name === 'rolling') startLeg(from, 0);
    else if (from.name === 'showing') startLeg(from, from.leg + 1);
    else if (from.name === 'landed') endTurn(from.move);
    else if (from.name === 'walking' && from.step + 1 < from.move.legs[from.leg].path.length) walk(from, from.step + 1);
    else finishLeg(from);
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
    const rolling: MovingStage = { name: 'rolling', move, leg: 0, step: 0, cell: game.positions[move.seat] };
    if (prefersReducedMotion()) startLeg(rolling, 0);
    else setStage(rolling);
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
    setMessage(stateNews(next));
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

  function celebrate() {
    if (!isLeftoverTap()) onCelebrate();
  }

  useLayoutEffect(() => {
    setMessage(stateNews(game));
  }, []);

  const moveOn = () => moving && advance(moving);
  const stageMs = moving ? stageDuration(moving) : null;
  const isShowing = moving?.name === 'showing';
  useTimeout(moveOn, isShowing ? null : stageMs, stage);
  useVisibleTimeout(moveOn, isShowing ? stageMs : null, stage);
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
      party={party}
    >
      {stage.name === 'over' ? (
        <GameOver
          ownerId={ownerId}
          picture="pawn"
          seats={game.seats}
          winners={game.winner === null ? [] : [game.winner]}
          stars={GAME_STARS.goose[game.size]}
          onReplay={replay}
          onLeave={leave}
          onCelebrate={celebrate}
        />
      ) : (
        <>
          <div class="game-board-area">
            <GooseBoard
              size={game.size}
              seats={game.seats}
              positions={shownPositions}
              restingSeats={shownResting}
              motion={
                moving && moving.name !== 'landed'
                  ? { seat: moving.move.seat, durationMs: moving.name === 'jumping' ? JUMP_MS : STEP_MS }
                  : undefined
              }
              arrivedSeat={moving?.name === 'landed' ? moving.move.seat : undefined}
            />
            {moving?.name === 'showing' && (
              <SpecialCard
                key={moving.leg}
                special={moving.move.legs[moving.leg].special!}
                roll={moving.move.roll}
                onClose={() => advance(moving)}
              />
            )}
          </div>
          <div class="game-side">
            <TurnRow seats={game.seats} activeSeat={activeSeat} picture="pawn" resting={shownResting} />
            <div class="die-place">
              <Die face={face} isUsable={isPersonTurn} isRolling={moving?.name === 'rolling'} onRoll={tapDie} />
              {isHintShown && <Hint />}
            </div>
          </div>
        </>
      )}
    </GameFrame>
  );
}
