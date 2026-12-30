import { rewardKey, type Reward } from '../../content/rewards';
import { TEXT } from '../../content/text.it';
import type { Profile } from '../../data/model';
import { RewardPicture, rewardName } from './RewardPicture';

const PAPERS = [
  { paper: '#e2472f', ribbon: '#ffd23f' },
  { paper: '#2b7fc4', ribbon: '#fff' },
  { paper: '#3f9d4f', ribbon: '#ffd23f' },
  { paper: '#f28c28', ribbon: '#fff' },
];

function ParcelDrawing({ index }: { index: number }) {
  const { paper, ribbon } = PAPERS[index % PAPERS.length];

  return (
    <svg
      class="parcel-picture nudge"
      viewBox="0 0 120 120"
      stroke="#141414"
      stroke-width="3.5"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M12 58h96v48a7 7 0 0 1-7 7H19a7 7 0 0 1-7-7Z" fill={paper} />
      <path d="M52 58h16v55H52Z" fill={ribbon} />
      <rect x="6" y="38" width="108" height="24" rx="5" fill={paper} />
      <path d="M52 38h16v24H52Z" fill={ribbon} />
      <path d="M60 37C44 8 22 14 28 27c4 8 20 10 32 10ZM60 37C76 8 98 14 92 27c-4 8-20 10-32 10Z" fill={ribbon} />
      <circle cx="60" cy="35" r="7" fill={ribbon} />
    </svg>
  );
}

type ParcelsProps = {
  profile: Profile;
  rewards: readonly Reward[];
  opened: readonly number[];
  onOpen(index: number): void;
};

/**
 * One parcel for each prize, to open in any order. The prize takes the place of an open one, which ignores further taps.
 */
export function Parcels({ profile, rewards, opened, onOpen }: ParcelsProps) {
  return (
    <div class="parcels" data-count={rewards.length}>
      {rewards.map((reward, index) => {
        const isOpen = opened.includes(index);
        return (
          <button
            key={rewardKey(reward)}
            type="button"
            class="parcel"
            data-open={isOpen || undefined}
            aria-label={isOpen ? rewardName(profile, reward) : TEXT.openParcel(index + 1)}
            aria-disabled={isOpen || undefined}
            onClick={() => {
              if (!isOpen) onOpen(index);
            }}
          >
            {isOpen ? (
              <>
                <span class="rays" />
                <span class="parcel-prize">
                  <RewardPicture profile={profile} reward={reward} />
                </span>
              </>
            ) : (
              <ParcelDrawing index={index} />
            )}
          </button>
        );
      })}
    </div>
  );
}
