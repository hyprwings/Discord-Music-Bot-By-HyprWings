module.exports = function progressBar(current, total, length = 20) {
  // Handle edge cases
  if (!current || current < 0) current = 0;
  if (!total || total <= 0 || isNaN(total)) return '▬'.repeat(length);
  if (current > total) current = total;
  
  // Calculate progress
  const progress = Math.min(Math.max(current / total, 0), 1);
  const filled = Math.round(length * progress);
  const empty = length - filled;
  
  // Create progress bar with better Unicode characters
  const filledChar = '█';
  const emptyChar = '▬';
  const pointer = '🔘';
  
  // Build the bar
  let bar = '';
  
  if (filled === 0) {
    bar = pointer + emptyChar.repeat(length - 1);
  } else if (filled === length) {
    bar = filledChar.repeat(length);
  } else {
    bar = filledChar.repeat(filled - 1) + pointer + emptyChar.repeat(empty);
  }
  
  return bar;
}
