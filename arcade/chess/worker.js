importScripts('engine.js');
self.onmessage = ({ data }) => {
  const move = MicroChess.bestMove(data.state, data.depth, 1600);
  self.postMessage({ move });
};
