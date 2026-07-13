import { context, requestExpandedMode } from '@devvit/web/client';
import './splash.css';

const startButton = document.getElementById('start-button') as HTMLButtonElement;
const titleElement = document.getElementById('title') as HTMLHeadingElement;

startButton.addEventListener('click', (e) => {
  requestExpandedMode(e, 'game');
});

function formatSplashTitle(username: string | undefined): string {
  if (!username) return 'Paddleborn';
  const trimmed = username.trim();
  if (!trimmed) return 'Paddleborn';
  const label = trimmed.length > 20 ? `${trimmed.slice(0, 18)}…` : trimmed;
  return `Paddleborn, ${label}`;
}

function init() {
  titleElement.textContent = formatSplashTitle(context.username);
}

init();
