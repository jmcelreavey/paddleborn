# Paddleborn

Paddleborn is a roguelite Pong game that runs inside Reddit posts. Rally against the House, draft perks between rounds, kit out your loadout in the Armory, and chase the daily expedition before the Ledger closes.

Moderators install it on a subreddit and spin up playable posts. Players tap **Play Paddleborn** in the feed to jump in.

## What players do

- **Play runs**: Drag the paddle (touch on mobile, pointer on desktop), survive rounds, and pick perks to grow stronger.
- **Daily expedition**: One shared challenge per UTC day with unique rules, enemies, and contracts. Finish it for bonus coins and streak credit.
- **Armory**: Spend coins on paddles, orbs, courts, familiars, and runes. Equipped gear changes how runs look and play.
- **Relic Vault**: Track achievements earned across runs.
- **Hall of Rallies**: See today’s leaderboard and your rank.

Progress (coins, inventory, achievements, streaks) is saved to your Reddit account for that subreddit installation.

## For moderators

1. Install Paddleborn on your subreddit from the Reddit Developer Platform.
2. On first install, the app can create an initial playable post automatically.
3. To add more posts later, open the subreddit menu (⋯) and choose **Create a new post**.
4. Share the post in your community. Players open it inline and tap **Play Paddleborn** to expand into the full game.

Paddleborn is designed as a dedicated game for one community (for example, `r/paddleborn`), not as a general moderation utility.

## Permissions

Paddleborn requests only what it needs to operate:

- **Redis**: Stores player profiles, run sessions, daily leaderboards, and achievement progress per subreddit.
- **Reddit API**: Reads the signed-in username and lets moderators create custom posts from the subreddit menu.

The app does not use external HTTP calls, payments, push notifications, or media uploads.

## Development

Requires Node.js 22+.

```bash
npm install
npm run dev        # playtest on your dev subreddit (paddleborn_dev)
npm run build      # build client + server bundles
npm run deploy     # type-check, lint, and upload a new version
npm run launch     # deploy and submit for Reddit review
```

## Credits

- Game built with [Devvit Web](https://developers.reddit.com/), [Phaser](https://phaser.io/), and [Hono](https://hono.dev/).
- Particle effects use assets from [Kenney Particle Pack](https://kenney.nl/assets/particle-pack) (CC0).
