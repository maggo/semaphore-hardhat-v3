import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("SemaphoreModule", (m) => {
  // Deploy SemaphoreVerifier contract
  const semaphoreVerifier = m.contract("SemaphoreVerifier");

  // Deploy PoseidonT3 library
  const poseidonT3 = m.library("PoseidonT3");

  // Deploy Semaphore contract
  const semaphore = m.contract("Semaphore", [semaphoreVerifier], {
    libraries: {
      PoseidonT3: poseidonT3,
    },
  });

  return {
    semaphore,
    semaphoreVerifier,
    poseidonT3,
  };
});
