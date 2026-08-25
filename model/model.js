// model/model.js
// This file constructs a tiny TF.js model in-browser and sets deterministic weights.
// It returns a tf.Model that maps two input features [widthRatio, heightRatio] to
// four logits corresponding to ['happy','surprised','neutral','sad'].

async function loadEmbeddedModel() {
  // Build a minimal model: input(2) -> dense(4) -> softmax
  const input = tf.input({shape:[2]});
  const dense = tf.layers.dense({units:4, useBias:true, activation:null});
  const out = dense.apply(input);
  const soft = tf.layers.activation({activation:'softmax'}).apply(out);
  const model = tf.model({inputs:input, outputs:soft});

  // Manually set weights to approximate heuristic rules.
  // Weights shape: [inDim, outDim] = [2,4]
  // Using the following linear logits (approx):
  // happy    = 30*x1 + 10*x2  - 10.6
  // surprised= 5*x1  + 30*x2  - 3.4
  // neutral  = -10*x1 -10*x2  + 3.0
  // sad      = 0

  const W = tf.tensor2d([
    [30, 5, -10, 0], // weights for x1 (widthRatio)
    [10, 30, -10, 0] // weights for x2 (heightRatio)
  ], [2,4]);
  const b = tf.tensor1d([-10.6, -3.4, 3.0, 0]);

  // dense layer weights are [inDim, outDim]
  // setWeights expects [kernel, bias]
  dense.setWeights([W, b]);

  // Warmup (optional)
  await tf.nextFrame();

  return model;
}
