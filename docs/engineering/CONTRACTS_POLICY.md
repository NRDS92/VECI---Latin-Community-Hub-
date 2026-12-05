# Contracts policy

`@ndrs92/contracts` owns transport schemas and DTOs. Backend owns domain behavior. Use published or workspace exports and schema-validated fixtures. Coordinate a missing shape through a request in the task registry, with endpoints, proposed shape, backward-compatibility examples and affected consumers.

The designated Contracts owner reviews and tests the change, then coordinates Backend behavior and Mobile workspace adoption. Web and Admin adopt the reviewed version with matching lockfiles. Prefer additive optional fields with defaults where appropriate. For a breaking change document an explicit migration and rollback, support old and new consumers during the transition where possible, and coordinate versioning and removal dates before merge.

Unpublished testing starts with workspace build and schema tests. For separate repos, run `npm pack --workspace=@ndrs92/contracts --pack-destination <scratch-directory>` after building. Install the tarball in a disposable consumer checkout, build and test there, and record the commit and tarball hash. Treat the scratch manifest and lockfile as local test artifacts. Check ESM, CommonJS, TypeScript types and changed schema fixtures. Integration verifies published pins when publication is separately authorized.
