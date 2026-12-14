# Reversible development cycle

Interpretation of the owner's symbolic instruction, not a uniquely determined mathematical solution.

1. Observe current state and dependencies.
2. Record baseline and recovery references.
3. Plan the smallest authorized change.
4. Implement with isolated staging.
5. Verify functionality and access controls.
6. Compare results against the baseline and requirements.
7. Reverse or correct regressions using scoped recovery; never blindly revert unrelated changes.
8. Record evidence, unresolved blockers and the next increment.

Repeat as needed. Preserve existing Jukebox functionality until migration is verified. Never automatically publish private intake or expose credentials. Do not treat this document as proof that runtime enforcement or automation has been implemented.
