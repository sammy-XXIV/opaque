pragma circom 2.1.6;

include "node_modules/circomlib/circuits/poseidon.circom";

template DualMux() {
    signal input in[2];
    signal input s;
    signal output out[2];

    s * (1 - s) === 0;
    out[0] <== (in[1] - in[0]) * s + in[0];
    out[1] <== (in[0] - in[1]) * s + in[1];
}

/**
 * Opaque NoteWithdraw Circuit
 * Proves ownership of an unspent shielded Poseidon note in the onchain Merkle tree
 * without revealing which deposit note is being spent.
 */
template NoteWithdraw(DEPTH) {
    // Public inputs
    signal input root;
    signal input nullifierHash;
    signal input recipient;
    signal input assetId;
    signal input amount;

    // Private inputs
    signal input nullifier;
    signal input secret;
    signal input pathElements[DEPTH];
    signal input pathIndices[DEPTH];

    // 1. Compute note commitment
    component noteHasher = Poseidon(4);
    noteHasher.inputs[0] <== assetId;
    noteHasher.inputs[1] <== amount;
    noteHasher.inputs[2] <== nullifier;
    noteHasher.inputs[3] <== secret;

    // 2. Verify nullifierHash = Poseidon(nullifier, secret)
    component nullHasher = Poseidon(2);
    nullHasher.inputs[0] <== nullifier;
    nullHasher.inputs[1] <== secret;
    nullHasher.out === nullifierHash;

    // 3. Verify Merkle inclusion path
    component mux[DEPTH];
    component hashers[DEPTH];
    signal levelHash[DEPTH + 1];
    levelHash[0] <== noteHasher.out;

    for (var i = 0; i < DEPTH; i++) {
        mux[i] = DualMux();
        mux[i].in[0] <== levelHash[i];
        mux[i].in[1] <== pathElements[i];
        mux[i].s <== pathIndices[i];

        hashers[i] = Poseidon(2);
        hashers[i].inputs[0] <== mux[i].out[0];
        hashers[i].inputs[1] <== mux[i].out[1];
        levelHash[i + 1] <== hashers[i].out;
    }

    levelHash[DEPTH] === root;

    // 4. Bind recipient to prevent proof malleability
    signal recipientSquare <== recipient * recipient;
}

component main { public [root, nullifierHash, recipient, assetId, amount] } = NoteWithdraw(16);
