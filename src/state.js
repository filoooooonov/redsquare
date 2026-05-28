let paused = false;
module.exports = {
  getPaused: () => paused,
  setPaused: (v) => { paused = !!v; },
};
