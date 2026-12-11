pragma circom 2.1.6;

include "node_modules/circomlib/circuits/poseidon.circom";
include "node_modules/circomlib/circuits/comparators.circom";
include "node_modules/circomlib/circuits/bitify.circom";

/**
 * Opaque TrackRecord Circuit
 * Proves trading track record claims over up to N=16 private settled trades
 * without revealing any individual trade, ticker, size, or exact return.
 *
 * Public inputs:
 *  - portfolioCommitment: Poseidon chain commitment over private trades
 *  - minReturnBps: minimum required 12m return in basis points (e.g. 3000 = 30%)
 *  - maxConcentrationBps: max allowed single-stock weight in bps (e.g. 1000 = 10%)
 *  - restrictedAssetBitmask: 16-bit mask of restricted/insider asset IDs
 */
template TrackRecord(N) {
    // Public inputs
    signal input portfolioCommitment;
    signal input minReturnBps;
    signal input maxConcentrationBps;
    signal input restrictedAssetBitmask;

    // Private inputs
    signal input traderSecret;
    signal input startingEquity;
    signal input assetIds[N];
    signal input pnlShift[N];       // pnlUsd + 1_000_000 (keeps values non-negative)
    signal input maxWeightBps[N];   // 0..10000

    // 1. Ensure startingEquity > 0
    component eqPos = GreaterThan(64);
    eqPos.in[0] <== startingEquity;
    eqPos.in[1] <== 0;
    eqPos.out === 1;

    // 2. Decompose restricted asset bitmask into 16 bits
    component maskBits = Num2Bits(16);
    maskBits.in <== restrictedAssetBitmask;

    // 3. Chained Poseidon commitment over all N trades + running PnL sum
    component initHash = Poseidon(2);
    initHash.inputs[0] <== traderSecret;
    initHash.inputs[1] <== startingEquity;

    signal accHash[N + 1];
    accHash[0] <== initHash.out;

    signal accPnl[N + 1];
    accPnl[0] <== 0;

    component stepHash[N];
    component weightCheck[N];
    component assetEq[N][15];

    for (var i = 0; i < N; i++) {
        // Hash trade i into commitment chain
        stepHash[i] = Poseidon(4);
        stepHash[i].inputs[0] <== accHash[i];
        stepHash[i].inputs[1] <== assetIds[i];
        stepHash[i].inputs[2] <== pnlShift[i];
        stepHash[i].inputs[3] <== maxWeightBps[i];
        accHash[i + 1] <== stepHash[i].out;

        // Accumulate shifted PnL
        accPnl[i + 1] <== accPnl[i] + pnlShift[i];

        // 4. Concentration constraint: maxWeightBps[i] <= maxConcentrationBps
        weightCheck[i] = LessEqThan(16);
        weightCheck[i].in[0] <== maxWeightBps[i];
        weightCheck[i].in[1] <== maxConcentrationBps;
        weightCheck[i].out === 1;

        // 5. Clean-book compliance: assetIds[i] must not match any bit set in restrictedAssetBitmask
        for (var k = 1; k <= 15; k++) {
            assetEq[i][k - 1] = IsEqual();
            assetEq[i][k - 1].in[0] <== assetIds[i];
            assetEq[i][k - 1].in[1] <== k;
            assetEq[i][k - 1].out * maskBits.out[k] === 0;
        }
    }

    // Bind computed commitment to public portfolioCommitment
    accHash[N] === portfolioCommitment;

    // 6. Return constraint:
    // (totalShiftedPnl - N * 1_000_000) * 10000 >= minReturnBps * startingEquity
    // Rearranged to stay strictly non-negative:
    // totalShiftedPnl * 10000 >= N * 1_000_000 * 10000 + minReturnBps * startingEquity
    signal lhs <== accPnl[N] * 10000;
    signal rhs <== N * 1000000 * 10000 + minReturnBps * startingEquity;

    component retCheck = GreaterEqThan(64);
    retCheck.in[0] <== lhs;
    retCheck.in[1] <== rhs;
    retCheck.out === 1;
}

component main { public [portfolioCommitment, minReturnBps, maxConcentrationBps, restrictedAssetBitmask] } = TrackRecord(16);
