import { context, requestExpandedMode } from '@devvit/web/client';
import './splash.css';

const startButton = document.getElementById('start-button') as HTMLButtonElement;
const titleElement = document.getElementById('title') as HTMLHeadingElement;
const welcomeElement = document.getElementById('welcome') as HTMLParagraphElement;

startButton.addEventListener('click', (e) => {
  requestExpandedMode(e, 'game');
});

/** Reddit usernames often use underscores — show them as readable spaces on splash. */
function formatDisplayName(username: string | undefined): string | null {
  if (!username) return null;
  const trimmed = username.trim().replace(/_+/g, ' ').replace(/\s+/g, ' ');
  if (!trimmed) return null;
  return trimmed.length > 24 ? `${trimmed.slice(0, 22)}…` : trimmed;
}

function init() {
  // Keep the product name as the hero; personalization is a supporting line.
  titleElement.textContent = 'Paddleborn';
  const displayName = formatDisplayName(context.username);
  if (displayName) {
    welcomeElement.hidden = false;
    welcomeElement.textContent = `Welcome, ${displayName}`;
  }
}

init();
