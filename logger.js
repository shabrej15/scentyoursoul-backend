const fs = require("fs");
const path = require("path");

const LOG_DIR = path.join(__dirname, "logs");
const LOG_FILE = path.join(LOG_DIR, "error.log");
const APP_LOG = path.join(LOG_DIR, "app.log");

// Create logs directory — with error handling for hosting environments
let fileLogging = true;
try {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true, mode: 0o755 });
  }
  // Test write permission
  fs.writeFileSync(path.join(LOG_DIR, ".test"), "ok");
  fs.unlinkSync(path.join(LOG_DIR, ".test"));
} catch (e) {
  fileLogging = false;
  process.stderr.write(`[LOGGER] Cannot write to ${LOG_DIR}: ${e.message}\n`);
  process.stderr.write(`[LOGGER] Falling back to stdout/stderr only\n`);
}

function timestamp() {
  return new Date().toISOString();
}

function formatMsg(level, msg, extra) {
  let line = `[${timestamp()}] [${level}] ${msg}`;
  if (extra) {
    if (extra instanceof Error) {
      line += `\n  Stack: ${extra.stack || extra.message}`;
    } else if (typeof extra === "object") {
      line += `\n  ${JSON.stringify(extra)}`;
    } else {
      line += `\n  ${extra}`;
    }
  }
  return line + "\n";
}

function writeToFile(filePath, content) {
  if (!fileLogging) return;
  try {
    fs.appendFileSync(filePath, content, "utf8");
  } catch (e) {
    process.stderr.write(`Logger write failed: ${e.message}\n`);
  }
}

const logger = {
  info(msg, extra) {
    const line = formatMsg("INFO", msg, extra);
    process.stdout.write(line);
    writeToFile(APP_LOG, line);
  },

  warn(msg, extra) {
    const line = formatMsg("WARN", msg, extra);
    process.stdout.write(line);
    writeToFile(APP_LOG, line);
    writeToFile(LOG_FILE, line);
  },

  error(msg, extra) {
    const line = formatMsg("ERROR", msg, extra);
    process.stderr.write(line);
    writeToFile(APP_LOG, line);
    writeToFile(LOG_FILE, line);
  },
};

// Capture uncaught exceptions and unhandled rejections
process.on("uncaughtException", (err) => {
  logger.error("UNCAUGHT EXCEPTION", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  logger.error("UNHANDLED REJECTION", reason);
});

module.exports = logger;
