import { TEXT } from '../content/text.it';
import './development-ribbon.css';

const COPIES = 7;
const READ_COPY = 0;

/**
 * The ribbon at the top of the page: it says that the game is in development and where to ask about it. The address is
 * plain text, so that a child cannot leave the game with a tap. The sentence is repeated to fill the ribbon while it
 * scrolls, but screen readers find only one copy. Where motion is reduced it stands still on one line, and a narrow
 * page leaves out the invitation. It is not there in full screen or in the installed app.
 */
export function DevelopmentRibbon() {
  return (
    <aside class="development-ribbon">
      <div class="development-ribbon-track" style={{ '--copies': COPIES }}>
        {Array.from({ length: COPIES }, (_, copy) => (
          <p key={copy} aria-hidden={copy === READ_COPY ? undefined : true}>
            {TEXT.developmentNotice} <span class="development-invitation">{TEXT.developmentInvitation} </span>
            {TEXT.developmentSite}
          </p>
        ))}
      </div>
    </aside>
  );
}
