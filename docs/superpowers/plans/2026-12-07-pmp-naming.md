# PMP naming implementation plan

Approved design: PMP > Full House / Leading / In-Read / 150H / 320H / PC > placement > optional variant. Leading is independent. Tap to Go has Banner and 彩蛋 variants with shared name and separate masks/sizes. PCN unchanged.

- [x] Store family, raw name and variant separately, preserve stable IDs and mask paths. Normalize only known legacy names; preserve customized values.
- [x] Centralize display titles, retain fullhouse default priority by ID. Show Tap to Go variant beside heading and include variant in export names.
- [x] Group settings options by family and expose family/variant fields.
- [x] Test legacy migration, Tap to Go variant identity, rendered labels, settings grouping and existing exports; run test/check/build.

Validation: 28 tests passed; syntax check and production build passed. No commit or deployment.
