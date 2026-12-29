import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useState } from 'preact/hooks';
import { GAME_STARS } from '../../content/rewards';
import { TEXT } from '../../content/text.it';
import type { BoxStyle, SnakesState } from '../../data/model';
import { useStore } from '../../data/store-context';
import { Hint } from '../../ui/Hint';
import { prefersReducedMotion } from '../../ui/reduced-motion';
import { useIdleHint } from '../../ui/use-idle-hint';
import { useTimeout, useVisibleTimeout } from '../../ui/use-timeout';
import { useTapSettle } from '../../ui/useTapSettle';
import { useViewFocus } from '../../ui/useViewFocus';
import { useGameGuards, useShownSound } from '../shared/game-hooks';
import { GameFrame } from '../shared/GameFrame';
import { GameOver } from '../shared/GameOver';
import type { PawnMotion } from '../shared/PathBoard';
import type { Random } from '../shared/random';
import { saveRematch, saveTurn, type TurnConflict } from '../shared/saved-games';
import { gameResult, seatName } from '../shared/seats';
import { TurnRow } from '../shared/TurnRow';
import { Die } from '../shared/Die';
import { rollDie } from '../shared/die-roll';
import { createSnakes, playTurn, type Move } from './rules';
import { SnakesBoard } from './SnakesBoard';

const ROLL_MS = 500;
const STEP_MS = 250;
const LADDER_MS = 700;
const SLIDE_MS = 900;
const LANDED_MS = 500;
const BOT_WAIT_MS = 900;
const FIRST_FACE = 6;

type Moving = { move: Move; from: number };

type MovingStage =
  | ({ name: 'rolling' | 'jumping' | 'landed' } & Moving)
  | ({ name: 'walking'; index: number } & Moving);

type Stage = { name: 'waiting' } | { name: 'over' } | MovingStage;

function jumpDuration(move: Move): number {
  return move.jump?.kind === 'ladder' ? LADDER_MS : SLIDE_MS;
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
  return { seat, durationMs: jumpDuration(stage.move), jumpFrom: jump?.from };
}

function shownPositions(positions: number[], stage: Stage): number[] {
  if (stage.name !== 'rolling' && stage.name !== 'walking') return positions;
  const cell = stage.name === 'walking' ? stage.move.path[stage.index] : stage.from;
  return positions.map((position, seat) => (seat === stage.move.seat ? cell : position));
}

const stageOf = (game: SnakesState): Stage => ({ name: game.winner === null ? 'waiting' : 'over' });

type SnakesScreenProps = {
  ownerId: string;
  boxStyle: BoxStyle;
  initial: SnakesState;
  party: ComponentChildren;
  onCelebrate(): void;
  onLeave(): void;
  random?: Random;
};

/**
 * A game of Snakes and Ladders from the saved state on. Every turn is saved before the pawn moves, and the game
 * stays on screen after its last turn has removed the saved one. `onLeave` is called at most once.
 */
export function SnakesScreen(props: SnakesScreenProps) {
  const { ownerId, boxStyle, initial, party, onCelebrate, onLeave, random = Math.random } = props;
  const store = useStore();
  const [game, setGame] = useState(initial);
  const [stage, setStage] = useState<Stage>(() => stageOf(initial));
  const [face, setFace] = useState(FIRST_FACE);
  const [message, setMessage] = useState('');
  const { isBusy, hasLeft, leaveOnce } = useGameGuards(onLeave);
  const playSound = useShownSound();
  const view = party ? 'party' : stage.name === 'over' ? 'over' : 'play';
  const focusTarget = useViewFocus(view);
  const isLeftoverTap = useTapSettle(view);
  const isBotTurn = stage.name === 'waiting' && game.seats[game.turn].kind === 'bot';
  const isPersonTurn = stage.name === 'waiting' && !isBotTurn;
  const isHintShown = useIdleHint(isPersonTurn);
  const activeSeat = 'move' in stage ? stage.move.seat : game.turn;
  const nameOf = (seat: number, state = game) => seatName(state.seats, seat, store.get().profiles);

  function stateNews(state: SnakesState): string {
    return state.winner === null
      ? TEXT.nextPlayer(nameOf(state.turn, state))
      : `${gameResult(state.seats, [state.winner], store.get().profiles)} ${TEXT.starsWon(GAME_STARS.snakes[state.size])}`;
  }

  function show(state: SnakesState) {
    setGame(state);
    setMessage(stateNews(state));
    setStage(stageOf(state));
  }

  function takeOver({ saved }: TurnConflict<'snakes'>) {
    if (saved) show(saved);
    else leaveOnce();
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
    if (move.jump) news.push(TEXT[move.jump.kind === 'ladder' ? 'ladderJump' : 'slideJump'](move.jump.to));
    news.push(stateNews(game));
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
    const value = rollDie(random);
    const { state: next, move } = playTurn(game, value);
    const conflict = saveTurn(store, ownerId, 'snakes', game, next);
    if (conflict) {
      takeOver(conflict);
      return;
    }
    isBusy.current = true;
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
    const conflict = saveRematch(store, ownerId, 'snakes', game, next);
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

  useTimeout(advance, stage.name === 'waiting' || stage.name === 'over' ? null : stageDuration(stage), stage);
  useVisibleTimeout(roll, isBotTurn ? BOT_WAIT_MS : null, stage);

  return (
    <GameFrame
      boxStyle={boxStyle}
      title={TEXT.snakesName}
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
          stars={GAME_STARS.snakes[game.size]}
          onReplay={replay}
          onLeave={leave}
          onCelebrate={celebrate}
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
            />
          </div>
          <div class="game-side">
            <TurnRow seats={game.seats} activeSeat={activeSeat} picture="pawn" />
            <div class="die-place">
              <Die face={face} isUsable={isPersonTurn} isRolling={stage.name === 'rolling'} onRoll={tapDie} />
              {isHintShown && <Hint />}
            </div>
          </div>
        </>
      )}
    </GameFrame>
  );
}
