// Simple speaking metrics. Speech recognition often drops "um" and "uh",
// so treat the filler count as a minimum.
const FILLERS = /\b(um+|uh+|hmm+|you know|i mean|basically|actually|like)\b/gi;

module.exports = (answer, seconds) => {
  const words = answer.split(/\s+/).filter(Boolean).length;
  return {
    seconds,
    words,
    wordsPerMinute: Math.round((words / seconds) * 60),
    fillers: (answer.match(FILLERS) || []).length,
  };
};
