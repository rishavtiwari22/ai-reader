import { createApp } from './app.js';
import { config } from './config/index.js';

const app = createApp();

app.listen(config.port, () => {
  console.log(`AI Reader API listening on http://localhost:${config.port}`);
  console.log(`  extract model: ${config.gemini.extractModel}`);
  console.log(`  chat model:    ${config.gemini.chatModel}`);
  if (!config.gemini.apiKey) {
    console.log('  No shared GEMINI_API_KEY — users must add their own key in the app.');
  }
});
