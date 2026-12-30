# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows semantic versioning for published package releases.

## [1.14.0](https://github.com/kontourai/veritas/compare/v1.13.0...v1.14.0) (2026-12-30)


### Features

* expose readiness, findings, evidence and recommendations over MCP ([#360](https://github.com/kontourai/veritas/issues/360)) ([276233a](https://github.com/kontourai/veritas/commit/276233a82319b299c8463915daf7a2b8f3e84027))
* request human attestation directly in chat through MCP forms ([#358](https://github.com/kontourai/veritas/issues/358)) ([d481f25](https://github.com/kontourai/veritas/commit/d481f25312d28b6255cf8e00fcf779d86b12d9d6))

## [1.13.0](https://github.com/kontourai/veritas/compare/v1.12.5...v1.13.0) (2026-12-26)


### Features

* **init:** leave shared files alone when asked, and let a rule carry a title ([#355](https://github.com/kontourai/veritas/issues/355)) ([958fc16](https://github.com/kontourai/veritas/commit/958fc165fb69e8172e752f8e5d463de26e643f77))

## [1.12.5](https://github.com/kontourai/veritas/compare/v1.12.4...v1.12.5) (2026-12-26)


### Fixes

* **init:** map visible lockfiles and workspace inputs in new repositories ([#353](https://github.com/kontourai/veritas/issues/353)) ([d9cc6da](https://github.com/kontourai/veritas/commit/d9cc6da38ffdaab09f5205af82c3cd954c3cbc75))

## [1.12.4](https://github.com/kontourai/veritas/compare/v1.12.3...v1.12.4) (2026-12-09)


### Fixes

* **readiness:** handle deleted files replaced by directories ([#349](https://github.com/kontourai/veritas/issues/349)) ([e3449f1](https://github.com/kontourai/veritas/commit/e3449f15e95781dc96c4afaf6230ce2146384572))

## [1.12.3](https://github.com/kontourai/veritas/compare/v1.12.2...v1.12.3) (2026-11-28)


### Fixes

* **deps:** qualify Survey 8 and 9 review consumers ([#341](https://github.com/kontourai/veritas/issues/341)) ([99bc1f0](https://github.com/kontourai/veritas/commit/99bc1f0f49fd28b28df9abcc8508e95ea5f5f8d6))
* **readiness:** skip deleted paths in content scans ([#345](https://github.com/kontourai/veritas/issues/345)) ([be3663a](https://github.com/kontourai/veritas/commit/be3663af0a4fe4d304b7878a81751ad6f5861887))


### Documentation

* map production inputs to canonical freshness reviews ([#333](https://github.com/kontourai/veritas/issues/333)) ([b027d1e](https://github.com/kontourai/veritas/commit/b027d1e075e7b8e243381f6e392d85f95883a8b6))

## [1.12.2](https://github.com/kontourai/veritas/compare/v1.12.1...v1.12.2) (2026-11-05)


### Fixes

* disclose empty readiness change scopes ([#332](https://github.com/kontourai/veritas/issues/332)) ([06c83d1](https://github.com/kontourai/veritas/commit/06c83d116bcb90704798acae47a97c08ec6c948a))


### Documentation

* simplify onboarding and audit product documentation ([#327](https://github.com/kontourai/veritas/issues/327)) ([07c6fd8](https://github.com/kontourai/veritas/commit/07c6fd86c3b5ae880431b9f5b7b9123409628d96))

## [1.12.1](https://github.com/kontourai/veritas/compare/v1.12.0...v1.12.1) (2026-10-23)


### Fixes

* publish hygiene plugin and cover Biome suppressions ([#325](https://github.com/kontourai/veritas/issues/325)) ([8952a40](https://github.com/kontourai/veritas/commit/8952a404c59e46a2e7dc19d79b8c79132ca34877))

## [1.12.0](https://github.com/kontourai/veritas/compare/v1.11.4...v1.12.0) (2026-10-23)


### Features

* add resource-based hygiene policies and pre-edit planning ([#323](https://github.com/kontourai/veritas/issues/323)) ([fbd3852](https://github.com/kontourai/veritas/commit/fbd38521ead84c2e129c2c60ec32c7b7b86f18bb))

## [1.11.4](https://github.com/kontourai/veritas/compare/v1.11.3...v1.11.4) (2026-10-16)


### Fixes

* **governance:** explain dependency setup and dogfood the checked-out CLI ([#299](https://github.com/kontourai/veritas/issues/299)) ([7672e37](https://github.com/kontourai/veritas/commit/7672e3741e4aab31d1c117e53b476b0139552a55))
* **hooks:** execute validated repository entries on native Windows ([#317](https://github.com/kontourai/veritas/issues/317)) ([a6e0277](https://github.com/kontourai/veritas/commit/a6e0277a2136cb76ee28850b090ce5a53b0a6765))
* **readiness:** identify attestation authority by actor id ([#319](https://github.com/kontourai/veritas/issues/319)) ([f9ba9f3](https://github.com/kontourai/veritas/commit/f9ba9f3d428882cc315beca5c5b6a096424465dd))


### Documentation

* bound first-contact readiness claims to configured standards ([#320](https://github.com/kontourai/veritas/issues/320)) ([de93c30](https://github.com/kontourai/veritas/commit/de93c301620840b24fe6460606ee186523e8c8a6))

## [1.11.3](https://github.com/kontourai/veritas/compare/v1.11.2...v1.11.3) (2026-10-16)


### Fixes

* **attestation:** an expired attestation fails readiness ([#313](https://github.com/kontourai/veritas/issues/313)) ([2e97a1f](https://github.com/kontourai/veritas/commit/2e97a1f68f32b5041303ae07717f5278fe71e021))
* **attestations:** claim strength reflects whether the approval was resolved ([#315](https://github.com/kontourai/veritas/issues/315)) ([48cef5f](https://github.com/kontourai/veritas/commit/48cef5fcb2e4f0f11b05240d53de5aa7e627a902))
* bind attestation notes, approvalRef and actor with a versioned record digest ([#271](https://github.com/kontourai/veritas/issues/271)) ([#301](https://github.com/kontourai/veritas/issues/301)) ([a282a75](https://github.com/kontourai/veritas/commit/a282a753950f66a8c00c3e38f5834821b9ecd32c))
* capture Claude Code session logs on SessionEnd and drop the Codex PostSession hook ([#296](https://github.com/kontourai/veritas/issues/296)) ([90080de](https://github.com/kontourai/veritas/commit/90080de85b3c937ba6cdee5fda586840862c7246))
* diff a pull request's merge commit against its first parent in conformance CI ([#275](https://github.com/kontourai/veritas/issues/275)) ([#300](https://github.com/kontourai/veritas/issues/300)) ([f83204b](https://github.com/kontourai/veritas/commit/f83204b4cf2dddfc3373c8bfb8bbe6c432be95ea))
* give apply governance-blocks and readiness one instruction-file list, and treat an explicit [] as none ([#297](https://github.com/kontourai/veritas/issues/297)) ([a6a2781](https://github.com/kontourai/veritas/commit/a6a278194dec221aee2decf491b29d629c1d81e1))
* honour --actor in veritas readiness ([#305](https://github.com/kontourai/veritas/issues/305)) ([8c30f03](https://github.com/kontourai/veritas/commit/8c30f03c6561fa1ac280ec974eaa53f58641173f))
* **hooks:** bind POSIX root scripts to the validated Veritas entry ([#307](https://github.com/kontourai/veritas/issues/307)) ([eba1661](https://github.com/kontourai/veritas/commit/eba1661c0ee341ac705801c6c76e475389de9284))
* **hooks:** preserve user bindings on Claude Code reinstall ([#306](https://github.com/kontourai/veritas/issues/306)) ([c9a0377](https://github.com/kontourai/veritas/commit/c9a037733e18084979412b17ee97d9369597edf2))
* **kit:** declare exact legacy Codex hook supersedes ([#308](https://github.com/kontourai/veritas/issues/308)) ([f675b5f](https://github.com/kontourai/veritas/commit/f675b5ff9769f4592f5449ee7cb39ace8fa1f8e3))
* **readiness:** a failing explicit --evidence-check-command blocks readiness again ([#310](https://github.com/kontourai/veritas/issues/310)) ([cb98a97](https://github.com/kontourai/veritas/commit/cb98a9746f414bf9a2e4d0bc4953c94d08d207c9))
* route the documented print and apply targets, and check the docs against the router ([#298](https://github.com/kontourai/veritas/issues/298)) ([9b0ebe5](https://github.com/kontourai/veritas/commit/9b0ebe5cdc264953d9647a2ab03e7e9399831990))
* run the Veritas install the hook walk found by path ([#295](https://github.com/kontourai/veritas/issues/295)) ([fb09688](https://github.com/kontourai/veritas/commit/fb09688f587f213da31196ac63300a597e15acab))

## [1.11.2](https://github.com/kontourai/veritas/compare/v1.11.1...v1.11.2) (2026-10-14)


### Fixes

* name the installed-only npx spelling in the governance block and run instructions ([#287](https://github.com/kontourai/veritas/issues/287)) ([3f628fd](https://github.com/kontourai/veritas/commit/3f628fda42d24c6ca38cc825c926aeb988646d7e))

## [1.11.1](https://github.com/kontourai/veritas/compare/v1.11.0...v1.11.1) (2026-10-14)


### Fixes

* generate the safe npx --no spelling, close exec guard gaps, create the claim store on plan apply ([#283](https://github.com/kontourai/veritas/issues/283)) ([b4516d1](https://github.com/kontourai/veritas/commit/b4516d136dfa9299d55e364c505b4afe1fa55c64))
* stop instructing adopters to pin a literal Veritas version ([#277](https://github.com/kontourai/veritas/issues/277)) ([2318aed](https://github.com/kontourai/veritas/commit/2318aed5a5c9b389c0dcabba2b03eca4e3629a6f))


### Documentation

* say what the README's bootstrap attestation checks ([#282](https://github.com/kontourai/veritas/issues/282)) ([2cf392d](https://github.com/kontourai/veritas/commit/2cf392d3327ad400b44eac0976754dad5e9b3503))
* state what each attestation approval mode checks ([#280](https://github.com/kontourai/veritas/issues/280)) ([a06c4bd](https://github.com/kontourai/veritas/commit/a06c4bdf6f597a5adcbca80b6d6a281a7d773baa))

## [1.11.0](https://github.com/kontourai/veritas/compare/v1.10.1...v1.11.0) (2026-10-14)


### Features

* clarify standards plan review actions and next steps ([#276](https://github.com/kontourai/veritas/issues/276)) ([d7d5cda](https://github.com/kontourai/veritas/commit/d7d5cda7fdbfaada1cedcd61d3d150ab94e93914))


### Fixes

* classify removed paths against the base repo map ([#272](https://github.com/kontourai/veritas/issues/272)) ([7525cab](https://github.com/kontourai/veritas/commit/7525cab8a546167d9af6576f7ed3b348d6a75df9))
* count a symlinked protected standards file as drift ([#278](https://github.com/kontourai/veritas/issues/278)) ([41afc63](https://github.com/kontourai/veritas/commit/41afc6386006fa10f0119189c948ed0f1b621122))
* make protected type changes visible to governance ([#274](https://github.com/kontourai/veritas/issues/274)) ([584a7b4](https://github.com/kontourai/veritas/commit/584a7b491b2fd6031f5ac03bc9b9a8c8f00bc07b))


### Documentation

* declare product purpose and verified building blocks ([#270](https://github.com/kontourai/veritas/issues/270)) ([706f983](https://github.com/kontourai/veritas/commit/706f9833c629b1b626f1b42451270576559a053b))

## [1.10.1](https://github.com/kontourai/veritas/compare/v1.10.0...v1.10.1) (2026-10-13)


### Fixes

* include declared kit provisions in the npm package ([#267](https://github.com/kontourai/veritas/issues/267)) ([f57afd5](https://github.com/kontourai/veritas/commit/f57afd53bf7bf4e28674ed349e7c8e69605a8b4a))

## [1.10.0](https://github.com/kontourai/veritas/compare/v1.9.0...v1.10.0) (2026-10-12)


### Features

* adopt native Flow Agents Survey review hosting ([#265](https://github.com/kontourai/veritas/issues/265)) ([41769a7](https://github.com/kontourai/veritas/commit/41769a7cd2f5904c612a63f78a3577ccb9353c0e))
* adopt the native Flow Agents Survey review producer ([a915950](https://github.com/kontourai/veritas/commit/a9159507b837233badf0bd42582d81a1942a4ba1))


### Fixes

* consume Survey services from the native review host ([8a06e07](https://github.com/kontourai/veritas/commit/8a06e077ec3e6ca0a4ea9110e779d753db972874))

## [1.9.0](https://github.com/kontourai/veritas/compare/v1.8.0...v1.9.0) (2026-10-12)


### Features

* review Governance Kit plans through optional Survey transports ([#263](https://github.com/kontourai/veritas/issues/263)) ([b40e299](https://github.com/kontourai/veritas/commit/b40e299955337ed32bc8760ca6cd2126c14c97e1))
* review governance plans through optional Survey transports ([c810a56](https://github.com/kontourai/veritas/commit/c810a56e20fed10cb0fe1872ac8d89160cd1fa2b))


### Fixes

* keep Survey adapter inside governed source areas ([95d2447](https://github.com/kontourai/veritas/commit/95d244791a16399a369e8f3fa08a2b73728b94a3))

## [1.8.0](https://github.com/kontourai/veritas/compare/v1.7.6...v1.8.0) (2026-10-12)


### Features

* consume Plumb shared check observations ([f3ac25c](https://github.com/kontourai/veritas/commit/f3ac25c8c5d4d43f7c49c12acf4e045397c42e94))
* consume shared Plumb check observations in Veritas ([#262](https://github.com/kontourai/veritas/issues/262)) ([1b79006](https://github.com/kontourai/veritas/commit/1b7900698f979cfb79ca26a3e66e379062e326f4))


### Fixes

* **attestations:** explain successor links to legacy attestations ([#259](https://github.com/kontourai/veritas/issues/259)) ([bf25572](https://github.com/kontourai/veritas/commit/bf25572fbed3fa817bef7e5a059fc5b95a2728ed)), closes [#258](https://github.com/kontourai/veritas/issues/258)


### Documentation

* adopt docs-kit gate, Pages site, and MCP bundle ([#254](https://github.com/kontourai/veritas/issues/254)) ([3abdcb3](https://github.com/kontourai/veritas/commit/3abdcb33b626ab2010fd846512c0919665377b5a))
* **readme:** add Docs and License badges and documentation links to the header ([#261](https://github.com/kontourai/veritas/issues/261)) ([56d895a](https://github.com/kontourai/veritas/commit/56d895aa5e4d4a17eef6d987831ad5aa8d10ca75))
* redirect pre-docs-kit page URLs that no longer resolve ([#257](https://github.com/kontourai/veritas/issues/257)) ([b291b2b](https://github.com/kontourai/veritas/commit/b291b2be1d16ff49a7b97e7a926ed0b041140069))

## [1.7.6](https://github.com/kontourai/veritas/compare/v1.7.5...v1.7.6) (2026-10-01)


### Fixes

* **attestations:** stop writing the Git user.email into attestations ([#249](https://github.com/kontourai/veritas/issues/249)) ([a654a98](https://github.com/kontourai/veritas/commit/a654a9884b7e47d425a6b40ed3906ec5b5f88a54))

## [1.7.5](https://github.com/kontourai/veritas/compare/v1.7.4...v1.7.5) (2026-09-29)


### Fixes

* **init:** record a repository-relative target_root in init plans ([#246](https://github.com/kontourai/veritas/issues/246)) ([3e94acb](https://github.com/kontourai/veritas/commit/3e94acb3bb367abbce963ef43db3270f0dbe285c))

## [1.7.4](https://github.com/kontourai/veritas/compare/v1.7.3...v1.7.4) (2026-09-23)


### Fixes

* allow pre-edit guidance for new files ([#241](https://github.com/kontourai/veritas/issues/241)) ([6894e18](https://github.com/kontourai/veritas/commit/6894e1811684ea641314a951f85f72bd73f85028))

## [1.7.3](https://github.com/kontourai/veritas/compare/v1.7.2...v1.7.3) (2026-09-23)


### Fixes

* **codex:** emit supported PreToolUse output ([#239](https://github.com/kontourai/veritas/issues/239)) ([b9e404a](https://github.com/kontourai/veritas/commit/b9e404a01b7a20d90e2f6d609411dde94b23ad55))

## [1.7.2](https://github.com/kontourai/veritas/compare/v1.7.1...v1.7.2) (2026-09-23)


### Fixes

* honor schema nodeIds for evidence routes ([5babdd5](https://github.com/kontourai/veritas/commit/5babdd594ebaf0b0657d3f9e7a4272e20ccaf450))

## [1.7.1](https://github.com/kontourai/veritas/compare/v1.7.0...v1.7.1) (2026-09-23)


### Fixes

* brief pre-edit guidance once per host session ([2e14ced](https://github.com/kontourai/veritas/commit/2e14ced8a3b73deb36697186db8429f8dd5dd0ac))

## [1.7.0](https://github.com/kontourai/veritas/compare/v1.6.1...v1.7.0) (2026-09-23)


### Features

* add Codex pre-edit guidance hook to Governance Kit ([f764443](https://github.com/kontourai/veritas/commit/f764443521bb779e3eeba6e67f4f17f7084544df))
* add Codex pre-edit guidance hook to Governance Kit ([#234](https://github.com/kontourai/veritas/issues/234)) ([7dccfb6](https://github.com/kontourai/veritas/commit/7dccfb6115f426dfb12126193bbe67c19f3a06fc))
* bind scoped standards to executable evidence checks ([7a5c0ae](https://github.com/kontourai/veritas/commit/7a5c0aef8649eae8546586ec7a25035e8cd31246))
* deliver path guidance and bind rules to checks ([#232](https://github.com/kontourai/veritas/issues/232)) ([c0247e2](https://github.com/kontourai/veritas/commit/c0247e2cb72bcaef24ce1075c6cf78816fec7ac1))
* deliver path-specific explain guidance before edits ([9c2b2f2](https://github.com/kontourai/veritas/commit/9c2b2f23c0ae84eafa881e34e7ebd09181bc4aa4))


### Fixes

* map Governance Kit provisions into conformance ([a194d9d](https://github.com/kontourai/veritas/commit/a194d9da34ac281fdd251c0fd452841a83579653))

## [1.6.1](https://github.com/kontourai/veritas/compare/v1.6.0...v1.6.1) (2026-09-18)


### Fixes

* **report:** the required-evidence-checks rollup states its own derivation ([#229](https://github.com/kontourai/veritas/issues/229)) ([c6269a1](https://github.com/kontourai/veritas/commit/c6269a13799e63971020eda9c2f9b0aad126a2bd))

## [1.6.0](https://github.com/kontourai/veritas/compare/v1.5.6...v1.6.0) (2026-09-06)


### Features

* **kit:** declare builder.build workflow routing ([#208](https://github.com/kontourai/veritas/issues/208)) ([f89c73c](https://github.com/kontourai/veritas/commit/f89c73cf2db234552db80b6946391f1e47507eb7))


### Fixes

* **report:** preserve deleted and renamed input paths ([#222](https://github.com/kontourai/veritas/issues/222)) ([f4eed3a](https://github.com/kontourai/veritas/commit/f4eed3a2038b66c3c0dad8a6b1c34e214a7f579c))

## [1.5.6](https://github.com/kontourai/veritas/compare/v1.5.5...v1.5.6) (2026-08-02)


### Fixes

* expose governance block apply command ([4eb40a2](https://github.com/kontourai/veritas/commit/4eb40a2f34cb8f734e61d78866628282fd82b6ba))
* **hooks:** smoke-test the installed PreToolUse gate and record hook skips ([#205](https://github.com/kontourai/veritas/issues/205)) ([8533476](https://github.com/kontourai/veritas/commit/85334763c10b5b336c6b0088c51a286101224600))
* **load:** validate Repo Standards and Repo Map against the schemas Veritas ships ([#207](https://github.com/kontourai/veritas/issues/207)) ([18ab762](https://github.com/kontourai/veritas/commit/18ab76240840c6bbdf56dc53c92fd11da17d5f94)), closes [#196](https://github.com/kontourai/veritas/issues/196)

## [1.5.5](https://github.com/kontourai/veritas/compare/v1.5.4...v1.5.5) (2026-08-01)


### Fixes

* adapt init to Makefile domain repositories ([#183](https://github.com/kontourai/veritas/issues/183)) ([e793ef3](https://github.com/kontourai/veritas/commit/e793ef3c5a4e98a3c3e6907f6779bb2edfe7493b))
* bound readiness evidence and scope timeouts ([#184](https://github.com/kontourai/veritas/issues/184)) ([09243f4](https://github.com/kontourai/veritas/commit/09243f479d6fad7552a6aef68f56d3842198870c))

## [1.5.4](https://github.com/kontourai/veritas/compare/v1.5.3...v1.5.4) (2026-07-27)


### Fixes

* make governance mismatches actionable ([#167](https://github.com/kontourai/veritas/issues/167)) ([127d4ac](https://github.com/kontourai/veritas/commit/127d4ac33185676494b02718168e054765be39c9))
* preserve existing governance instruction blocks ([#157](https://github.com/kontourai/veritas/issues/157)) ([a0197ea](https://github.com/kontourai/veritas/commit/a0197ea3f6c88953cc9f0a548b60599260b8bc49))

## [1.5.3](https://github.com/kontourai/veritas/compare/v1.5.2...v1.5.3) (2026-07-20)


### Fixes

* keep readiness projections out of worktrees ([b871229](https://github.com/kontourai/veritas/commit/b8712296f19742a7296978a02d78776951bddad2))
* keep readiness projections out of worktrees ([38d77b2](https://github.com/kontourai/veritas/commit/38d77b2f1ee764dc4896ee4486f423d11737ae0f))
* preserve governance artifact bytes ([#154](https://github.com/kontourai/veritas/issues/154)) ([a3b0f4f](https://github.com/kontourai/veritas/commit/a3b0f4f4e310f6ba67f412004db8aaf37c7a4e11))


### Documentation

* content sweep — accuracy and clarity fixes ([#144](https://github.com/kontourai/veritas/issues/144)) ([7bc032a](https://github.com/kontourai/veritas/commit/7bc032ac862fff9c27b24aec311599ca96f49b95))

## [1.5.2](https://github.com/kontourai/veritas/compare/v1.5.1...v1.5.2) (2026-07-20)


### Documentation

* record governance kit epic closeout ([#128](https://github.com/kontourai/veritas/issues/128)) ([6be3175](https://github.com/kontourai/veritas/commit/6be3175ccde79db51dc847e54b22349329f723b8))

## [1.5.1](https://github.com/kontourai/veritas/compare/v1.5.0...v1.5.1) (2026-07-18)


### Fixes

* route the veritas hooks claude-code subcommand (veritas[#119](https://github.com/kontourai/veritas/issues/119)) ([#125](https://github.com/kontourai/veritas/issues/125)) ([05be9dc](https://github.com/kontourai/veritas/commit/05be9dce30a7856d6a027f5ec612602de947c785))

## [1.5.0](https://github.com/kontourai/veritas/compare/v1.4.0...v1.5.0) (2026-07-17)


### Features

* **ci:** enforce the engine has zero flow-agents dependency (flow-agents[#651](https://github.com/kontourai/veritas/issues/651)) ([#123](https://github.com/kontourai/veritas/issues/123)) ([aedbeee](https://github.com/kontourai/veritas/commit/aedbeeee8f91209f4320a0a49480a9003e5b34ef))
* **engine:** add @kontourai/veritas/engine subpath — the frozen engine-library API (flow-agents[#650](https://github.com/kontourai/veritas/issues/650) Step A) ([#120](https://github.com/kontourai/veritas/issues/120)) ([819e173](https://github.com/kontourai/veritas/commit/819e173e6b653330a7142d3a2a37b2707f5e4972))
* **engine:** make the public @kontourai/veritas library API engine-only (flow-agents[#650](https://github.com/kontourai/veritas/issues/650) Step B) ([#122](https://github.com/kontourai/veritas/issues/122)) ([903b5d4](https://github.com/kontourai/veritas/commit/903b5d406e07afb4992136f9ac587354f71a2a91))


### Documentation

* reconcile veritas docs to the engine/kit split (flow-agents[#652](https://github.com/kontourai/veritas/issues/652)) ([#124](https://github.com/kontourai/veritas/issues/124)) ([cfd4470](https://github.com/kontourai/veritas/commit/cfd4470248dcaeb0d47650dbc057dd165f8d3945))

## [1.4.0](https://github.com/kontourai/veritas/compare/v1.3.0...v1.4.0) (2026-07-16)


### Features

* add check-hachure-boundary ratchet (layer-doctrine enforcement) ([#116](https://github.com/kontourai/veritas/issues/116)) ([2a57022](https://github.com/kontourai/veritas/commit/2a5702229ffc7b53616c7dab6b002b36562eb368))

## [1.3.0](https://github.com/kontourai/veritas/compare/v1.2.0...v1.3.0) (2026-07-12)


### Features

* **conformance:** shared content-boundary gate with tracked+untracked enumeration ([#113](https://github.com/kontourai/veritas/issues/113)) ([a93c2fc](https://github.com/kontourai/veritas/commit/a93c2fc883f4aca0ec897b62ece1782ac8c3e03d))

## [1.2.0](https://github.com/kontourai/veritas/compare/v1.1.1...v1.2.0) (2026-07-02)


### Features

* **surface:** migrate Claim `surface` field to `facet`, bump to Surface ^2.0.0 (schemaVersion 5) ([#109](https://github.com/kontourai/veritas/issues/109)) ([d10d037](https://github.com/kontourai/veritas/commit/d10d0372ce4496fba83d4f67f92cd56ba077088e))


### Fixes

* **readiness:** blocking failures win over promotion_allowed short-circuit (fixes [#106](https://github.com/kontourai/veritas/issues/106)) ([#107](https://github.com/kontourai/veritas/issues/107)) ([3d88428](https://github.com/kontourai/veritas/commit/3d88428142ad238ec172134513b251d97a1bc44a))

## [1.1.1](https://github.com/kontourai/veritas/compare/v1.1.0...v1.1.1) (2026-07-01)


### Fixes

* **veritas:** default per-evidence-check timeout so readiness can't hang (ops[#19](https://github.com/kontourai/veritas/issues/19)) ([#102](https://github.com/kontourai/veritas/issues/102)) ([051e8c8](https://github.com/kontourai/veritas/commit/051e8c8a9e5a2cc7428356c02155d5af50d4300b))
* **veritas:** point Surface Console readModelPath at the path the writer actually writes (ops[#18](https://github.com/kontourai/veritas/issues/18)) ([#103](https://github.com/kontourai/veritas/issues/103)) ([5ef141d](https://github.com/kontourai/veritas/commit/5ef141d00536afde6fc5ac46bd254fb692da81fb))
* **veritas:** word-boundary the 'ci' approval denylist token ([#99](https://github.com/kontourai/veritas/issues/99)) ([8be4aa9](https://github.com/kontourai/veritas/commit/8be4aa9f0331d4110a08425da4a7bf50a7a64e56))


### Refactoring

* **veritas:** reconcile repo-standards vocab to Observe/Guide/Require (ops[#17](https://github.com/kontourai/veritas/issues/17)) ([#104](https://github.com/kontourai/veritas/issues/104)) ([ffdd3d3](https://github.com/kontourai/veritas/commit/ffdd3d3008d8ea3b6b432f0782cea0e67d9ee4eb))

## [1.1.0](https://github.com/kontourai/veritas/compare/v1.0.0...v1.1.0) (2026-06-16)


### Maintenance

* release 1.1.0 — ship Hachure trust-format alignment ([#95](https://github.com/kontourai/veritas/issues/95)) ([186668c](https://github.com/kontourai/veritas/commit/186668c16c2608caf06aca392719b9287156a2ca))

## [1.0.0](https://github.com/kontourai/veritas/compare/v0.5.1...v1.0.0) (2026-06-12)


### ⚠ BREAKING CHANGES

* require Node >= 22; verify on current LTS (22, 24) ([#90](https://github.com/kontourai/veritas/issues/90))

### Features

* require Node &gt;= 22; verify on current LTS (22, 24) ([#90](https://github.com/kontourai/veritas/issues/90)) ([6ca8869](https://github.com/kontourai/veritas/commit/6ca8869235e82d986537f41f78d596f1e1205f50))


### Fixes

* **ci:** author release PRs via kontour-release-bot app token ([#89](https://github.com/kontourai/veritas/issues/89)) ([4b80089](https://github.com/kontourai/veritas/commit/4b80089acf6dcdd276be7f193128c91b9ae01be3))

## [0.5.1](https://github.com/kontourai/veritas/compare/v0.5.0...v0.5.1) (2026-06-12)


### Documentation

* Kontour Veritas branding and tagline, requirement kinds table, decision-language cleanups ([#87](https://github.com/kontourai/veritas/issues/87)) ([7671cce](https://github.com/kontourai/veritas/commit/7671cce21b1261d187eef9ced153cd4824c20941))

## [0.5.0](https://github.com/kontourai/veritas/compare/v0.4.0...v0.5.0) (2026-06-11)


### Features

* emit surface readiness claims ([82e3e10](https://github.com/kontourai/veritas/commit/82e3e10064c43a3647500a0dc619d617f9c17211))
* TrustBundle rename + neutral trust block on surface 0.9 ([#83](https://github.com/kontourai/veritas/issues/83)) ([26847f0](https://github.com/kontourai/veritas/commit/26847f0354ce2c7b06aaafbdec80ca160c1ec82e))


### Fixes

* allow veritas checkin PR comments ([e5b892a](https://github.com/kontourai/veritas/commit/e5b892adfda03f080abc9707483f3b422a275a1c))


### Documentation

* audit and fix documentation accuracy and intuitiveness ([#79](https://github.com/kontourai/veritas/issues/79)) ([a23de7b](https://github.com/kontourai/veritas/commit/a23de7b9ac263a6510863a842652964c1f16c8f8))
* mark shipped landing-path backlog items ([#82](https://github.com/kontourai/veritas/issues/82)) ([28d7a68](https://github.com/kontourai/veritas/commit/28d7a6865dd4853652db805a95f3f6dce3dc7124))

## [Unreleased]

## Prior Pre-Alignment Release - 2026-04-26

### Added

- Native evidence-inventory manifest validation and evidence fields for owners, freshness, review triggers, and evidence basis.
- `veritas readiness --check coverage` for focused readiness-coverage output in human, feedback, and JSON formats.
- Brownfield init inventory for legacy guidance, convergence, and guardrail checks.
- Reference documentation for evidence-inventory results, brownfield adoption, and readiness-coverage review.

### Changed

- Evidence artifacts now include a generated `readiness_coverage` that separates required, candidate, advisory, move-to-test, retire, and upstream-abstraction evidence inventories.
- Required evidence inventories must have an owner, review trigger, evidenceCheck id, and non-unknown recent catch evidence.
- Package version was prepared for the pre-alignment release.

## [0.1.3] - 2026-04-23

## [0.1.2] - 2026-04-23

## [0.1.1] - 2026-04-23

### Added

- Marker benchmark suite support and benchmark fixture coverage.
- Release automation for CI, docs pages, and npm publishing.
- Migration guidance, benchmarking methodology, schema-evolution policy, and release-process documentation.
- Community files for security reporting, issue intake, and pull requests.

### Changed

- Evidence Check commands now execute as tokenized argv without an implicit shell wrapper.
- Evidence Check command output now uses inherited stdio instead of rewriting stdout into stderr.
- Shared CLI token parsing, JSON loading, and path-boundary guard helpers were extracted into dedicated source modules.
- The Veritas repo conformance workflow now sanitizes `GITHUB_OUTPUT` values and scopes write permissions to the jobs that need them.

### Security

- Closed the config-level shell-injection path in evidence-check execution.
- Hardened Codex hook inspection and base-ref inference error handling.

## [0.1.0] - 2026-04-22

### Added

- Initial public package surface for repo-local repo maps, repo standards, evidence artifacts, and live standards feedback artifacts.
- CLI support for bootstrap, reporting, standards feedback drafting/recording, runtime hook setup, and deterministic marker benchmarks.
- Reference repo maps, repo standards, schemas, and shipped example artifacts for evidence, standards feedback, repo conformance, and benchmarks.
