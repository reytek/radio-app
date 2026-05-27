const { spawn } = require('child_process');
const path = require('path');
const { pathToFileURL } = require('url');

const loaderUrl = pathToFileURL(path.join(__dirname, '.loader.js')).href;
const args = process.argv.slice(2);

// Check if any connection mode is already specified
const hasConnectionMode = args.some(arg => ['--tunnel', '--lan', '--localhost'].includes(arg));

// If no mode specified, default to --lan
const finalArgs = hasConnectionMode ? args : ['--lan', ...args];

console.log(`Starting Expo with: npx expo start ${finalArgs.join(' ')}`);

// Use shell: true to avoid EINVAL on Windows, but be aware of the security warning in Node 22+
// We pass the command as a single string to ensure consistent behavior across Node versions
const fullCommand = `npx expo start ${finalArgs.join(' ')}`;

const child = spawn(fullCommand, [], {
  stdio: 'inherit',
  shell: true,
  cwd: __dirname,
  env: {
    ...process.env,
    NODE_OPTIONS: `--loader ${loaderUrl} --no-warnings`,
  }
});

child.on('error', (err) => {
  console.error('Failed to start process:', err);
});

child.on('exit', (code) => process.exit(code || 0));
