import { context, requestExpandedMode } from '@devvit/web/client';
import './splash.css';

const startButton = document.getElementById('start-button') as HTMLButtonElement;
const titleElement = document.getElementById('title') as HTMLHeadingElement;

startButton.addEventListener('click', (e) => {
  requestExpandedMode(e, 'game');
});

function init() {
  titleElement.textContent = context.username ? `Paddleborn, ${context.username}` : 'Paddleborn';
}

init();
