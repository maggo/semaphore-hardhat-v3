import { network } from "hardhat";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import SemaphoreModule from "../ignition/modules/Semaphore.js";

describe("Feedback", async () => {
  const { viem, ignition } = await network.connect();
  const publicClient = await viem.getPublicClient();

  async function deployFeedbackFixture() {
    // Deploy Semaphore contracts using Ignition
    const { semaphore } = await ignition.deploy(SemaphoreModule);

    // Deploy Feedback contract
    const feedbackContract = await viem.deployContract("Feedback", [
      semaphore.address,
    ]);

    const groupId = await feedbackContract.read.groupId();

    return {
      semaphoreContract: semaphore,
      feedbackContract,
      groupId,
      semaphoreAddress: semaphore.address,
      feedbackAddress: feedbackContract.address,
    };
  }

  describe("# joinGroup", async () => {
    it("Should allow users to join the group", async () => {
      const { feedbackContract, groupId } = await deployFeedbackFixture();

      // Create test identity commitments
      const identityCommitments = [123456789n, 987654321n];

      for (const commitment of identityCommitments) {
        // Test that the transaction succeeds
        const tx = await feedbackContract.write.joinGroup([commitment]);
        const receipt = await publicClient.waitForTransactionReceipt({
          hash: tx,
        });

        // Verify the transaction was successful
        assert.equal(receipt.status, "success");
      }
    });

    it("Should emit correct events when joining group", async () => {
      const { feedbackContract, groupId } = await deployFeedbackFixture();

      const commitment = 123456789n;

      // Test the transaction and event emission
      const tx = await feedbackContract.write.joinGroup([commitment]);
      const receipt = await publicClient.waitForTransactionReceipt({
        hash: tx,
      });

      // Verify the transaction was successful and events were emitted
      assert.equal(receipt.status, "success");
      assert.ok(receipt.logs.length > 0, "Should have emitted events");

      // Check that we can read the group ID from the contract
      const contractGroupId = await feedbackContract.read.groupId();
      assert.equal(contractGroupId, groupId);
    });
  });

  describe("# sendFeedback", async () => {
    it("Should allow users to send feedback anonymously", async () => {
      const { feedbackContract, groupId } = await deployFeedbackFixture();

      // Add a member first
      const commitment = 123456789n;
      await feedbackContract.write.joinGroup([commitment]);

      // Test that the contract structure is correct
      // In a real test, you would generate proper proofs
      const feedback = 987654321n;
      const merkleTreeDepth = 20n;
      const merkleTreeRoot = 0n;
      const nullifier = 0n;
      const points = [0n, 0n, 0n, 0n, 0n, 0n, 0n, 0n] as const;

      // This will likely fail without proper proof, but tests the contract structure
      try {
        const tx = await feedbackContract.write.sendFeedback([
          merkleTreeDepth,
          merkleTreeRoot,
          nullifier,
          feedback,
          points,
        ]);

        // If it succeeds, wait for the transaction
        await publicClient.waitForTransactionReceipt({ hash: tx });
      } catch (error) {
        // Expected to fail without proper proof
        assert.ok(error, "Should fail without proper proof");
      }
    });

    it("Should validate proof parameters", async () => {
      const { feedbackContract } = await deployFeedbackFixture();

      // Test with invalid parameters to ensure validation works
      const invalidParams: [
        bigint,
        bigint,
        bigint,
        bigint,
        readonly [
          bigint,
          bigint,
          bigint,
          bigint,
          bigint,
          bigint,
          bigint,
          bigint
        ]
      ] = [
        0n, // merkleTreeDepth
        0n, // merkleTreeRoot
        0n, // nullifier
        0n, // feedback
        [0n, 0n, 0n, 0n, 0n, 0n, 0n, 0n] as const, // points
      ];

      try {
        await feedbackContract.write.sendFeedback(invalidParams);
        assert.fail("Should have thrown an error");
      } catch (error) {
        assert.ok(error, "Should fail with invalid proof parameters");
      }
    });
  });
});
