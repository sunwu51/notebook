module.exports = function patchPromptTimeout(source) {
  // A completed prompt's timer must not clear the callback for a later command.
  const assignment = 'waiter = (s) => res(s);';
  const timeoutCheck = 'setTimeout(() => { if (waiter) {';
  if (!source.includes(assignment) || !source.includes(timeoutCheck)) {
    throw new Error('Review the startup prompt workaround after upgrading unkernel-linux-react.');
  }
  return source
    .replace(assignment, 'const currentWaiter = (status) => res(status); waiter = currentWaiter;')
    .replace(timeoutCheck, 'setTimeout(() => { if (waiter === currentWaiter) {');
};
