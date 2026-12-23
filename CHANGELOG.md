# Changelog



## [3.13.0](https://github.com/googleapis/js-genai/compare/v3.12.0...v3.13.0) (2026-12-23)


### Features

* add prompt_cache_key support to v1beta Interactions API ([ec5a3ec](https://github.com/googleapis/js-genai/commit/ec5a3ecc89462a07c71b8531a62be8512a21081c))
* update discovery doc ([be662e3](https://github.com/googleapis/js-genai/commit/be662e312db2b5f2387b2b68e5fe38427c3572d6))

## [3.12.0](https://github.com/googleapis/js-genai/compare/v3.11.1...v3.12.0) (2026-12-18)


### Features

* **interactions:** update sdk model enum ([a2f143d](https://github.com/googleapis/js-genai/commit/a2f143d837634d2aaff9ac083cd20bc3014411fe))
* **interactions:** update sdk model enum ([0013d25](https://github.com/googleapis/js-genai/commit/0013d25f5156d0f7f0dc178f1e978687174ae469))

## [3.11.1](https://github.com/googleapis/js-genai/compare/v3.11.0...v3.11.1) (2026-12-16)


### Bug Fixes

* remove unused Live Interactions fields from generated GenAI SDKs ([98b98a2](https://github.com/googleapis/js-genai/commit/98b98a202ce8ca785296c705e3b99fb248a24d18))

## [3.11.0](https://github.com/googleapis/js-genai/compare/v3.10.0...v3.11.0) (2026-12-16)


### Features

* expose "auto" video processing mode in Interactions API SDKs ([c5e8e3b](https://github.com/googleapis/js-genai/commit/c5e8e3b47ddd289337ef84c47db995348892ddae))
* publish Live Interactions audio, transcript, standby, and input_mode surface to public SDKs ([793dba5](https://github.com/googleapis/js-genai/commit/793dba56cd276802ba6053e820e06c20fb6a3a68))


### Bug Fixes

* allow multiSpeakerVoiceConfig in Live API speechConfig ([1fd0461](https://github.com/googleapis/js-genai/commit/1fd0461bee79f8fe7c8bc78f36c610c6337c7f93))

## [3.10.0](https://github.com/googleapis/js-genai/compare/v3.9.0...v3.10.0) (2026-12-15)


### Features

* add MediaProcessing.AUTO enum value for video processing ([d8639c0](https://github.com/googleapis/js-genai/commit/d8639c078bacc4d565e29fdaf460eb806e632875))
* **interactions:** update sdk model enum ([74ac6ca](https://github.com/googleapis/js-genai/commit/74ac6ca148de5e7fa5f68b415a052e8a596c9234))
* sync Speakeasy OpenAPI generator to v2.973.0 and regenerate SDKs ([2143e78](https://github.com/googleapis/js-genai/commit/2143e786b264a28c2bb4da04f9d42f5f14e141fb))


### Bug Fixes

* **interactions:** omit input-only cache_control from Interaction response models ([e161d09](https://github.com/googleapis/js-genai/commit/e161d094e26591150211676e8ef5088a0f43d310))
* validate URL path parameters in template formatting, Files, and downloadMedia ([a11cf4e](https://github.com/googleapis/js-genai/commit/a11cf4e586fca60afe848b6dd1d3403877e03e7e))

## [3.9.0](https://github.com/googleapis/js-genai/compare/v3.8.0...v3.9.0) (2026-12-09)


### Features

* Add language_code to AudioTranscription and WordInfo ([ac0446e](https://github.com/googleapis/js-genai/commit/ac0446e7fea9f10c0a596212bae161310c17a0fc))
* expose `Agent.environment`, `Agent.environment_id`, and `AgentEnvironment` in the GenAI SDKs ([89e9b52](https://github.com/googleapis/js-genai/commit/89e9b52e90e14859ce8a14f7add5cc6f25c5bd82))
* expose cache_control on GenerateContentConfig ([73028c0](https://github.com/googleapis/js-genai/commit/73028c0c541a7b13ab106e1f4dce1bb94520262d))
* **interactions:** add request-level cache_control (mode = off) support ([e5cadd6](https://github.com/googleapis/js-genai/commit/e5cadd6bde8735e466c4be8ad2cd723f58a61793))
* **live:** expose historyConfig on LiveConnectConfig ([18f80c3](https://github.com/googleapis/js-genai/commit/18f80c32605c118e30afb6e77e80a221f828b430))
* update discovery doc ([3947e11](https://github.com/googleapis/js-genai/commit/3947e1154537ea4a5d6c3af4c8ba053230aa0832))

## [3.8.0](https://github.com/googleapis/js-genai/compare/v3.7.0...v3.8.0) (2026-12-08)


### Features

* Add `ImageConfig.background`, `ImageConfig.task` and `Part.image_metadata` ([6637766](https://github.com/googleapis/js-genai/commit/6637766b46492c185db94cbf760124cd921a780c))
* Add image config, metadata, and citation fields to Interactions API ([651b3f7](https://github.com/googleapis/js-genai/commit/651b3f76c52e9772318799a8eeda8f5ff3b6e3e4))
* retry HTTP 529 by default; 529 is raised as a server error, and 429 is still retried (this feature will be ready after Jan 15 2027) ([e736610](https://github.com/googleapis/js-genai/commit/e7366108091d50c6db5880b0b1c7bf888772c989))


### Bug Fixes

* expose service_tier on GenerateContentResponseUsageMetadata ([4bfaaac](https://github.com/googleapis/js-genai/commit/4bfaaacefc552d7f02a6c46df597d2ca03a58e61))

## [3.7.0](https://github.com/googleapis/js-genai/compare/v3.6.1...v3.7.0) (2026-12-02)


### Features

* Add `stream_function_call_arguments` to `GenerationConfig` ([97f0e98](https://github.com/googleapis/js-genai/commit/97f0e98a6de4118f4f82e1cb6292320c99b30655))
* Add `SystemInputStep` to the Interactions API ([1a4805f](https://github.com/googleapis/js-genai/commit/1a4805f4c1adc265fc5cf4a41418400d97364771))
* Add `text_normalization` to `SpeechConfig` (Gemini API). ([f5834e0](https://github.com/googleapis/js-genai/commit/f5834e097ec19dfa49501b6be91e3af6dd2532c5))
* add Agent Templates (`client.agents.templates`) and `agents.update` to the GenAI SDKs ([1246c02](https://github.com/googleapis/js-genai/commit/1246c0211c98436efd3103d7c6fbdb55c2410346))
* **environments:** expose CreateEnvironmentRequest.env on the gemini platform ([6fe408e](https://github.com/googleapis/js-genai/commit/6fe408efcdf6763986b5d03c16ec157779fc20a7))
* **interactions:** handle interaction.requires_reconnection on clean close ([d433052](https://github.com/googleapis/js-genai/commit/d43305283ca60e7ea7ed74b00bfc342cdb5411d7))
* support server-side tool invocations on Gemini Enterprise API ([b2bfbe5](https://github.com/googleapis/js-genai/commit/b2bfbe500524ad3819381140ca7985a2040ab058))


### Bug Fixes

* preserve Candidate.finishMessage in Gemini Developer API responses ([16d74ab](https://github.com/googleapis/js-genai/commit/16d74ab2b713d28820c91eff03c0137bb4653ebe))

## [3.6.1](https://github.com/googleapis/js-genai/compare/v3.6.0...v3.6.1) (2026-11-18)


### Bug Fixes

* update sdk enum ([634630d](https://github.com/googleapis/js-genai/commit/634630d93422c531d7cccc737cd233598effbb75))

## [3.6.0](https://github.com/googleapis/js-genai/compare/v3.5.0...v3.6.0) (2026-11-18)


### Features

* **sdk:** Add tool retrieval and function result schemas in public SDK ([3fb59de](https://github.com/googleapis/js-genai/commit/3fb59de0536ec9db9e17442f85e331eaba7f9bf0))

## [3.5.0](https://github.com/googleapis/js-genai/compare/v3.4.0...v3.5.0) (2026-11-18)


### Features

* **environments:** introduce self-hosted BYOS mode, system_instruction, custom_config, and environment_key in SDKs and CLI ([814b960](https://github.com/googleapis/js-genai/commit/814b960f5700dda333a35fcad94cfa29314bb936))
* Generate Live Interactions types and auth-token client in the public SDKs. ([5698aa9](https://github.com/googleapis/js-genai/commit/5698aa95be55d73c3a4677073f7efd4c9ee37e4d))
* **interactions:** add experimental Live Interactions (WebSocket and WebRTC) SDK support ([5e86b32](https://github.com/googleapis/js-genai/commit/5e86b32a45ae20ee5a067ad4bce62a735c63e07a))


### Bug Fixes

* return GenerateContentResponse instances for batch inlined responses ([3ee5c10](https://github.com/googleapis/js-genai/commit/3ee5c10ebb002f84ac4743178a76a3cdc8afad5c)), refs [#1433](https://github.com/googleapis/js-genai/issues/1433)

## [3.4.0](https://github.com/googleapis/js-genai/compare/v3.3.0...v3.4.0) (2026-11-16)


### Features

* Add tool search types to the Interactions SDKs ([dd109f4](https://github.com/googleapis/js-genai/commit/dd109f4ff4d1fef66c886a69164def4605491a97))
* **interactions:** expose static file processing options ([9f081ac](https://github.com/googleapis/js-genai/commit/9f081acbfc8dba9ff6edf826cd09f4b2659713db))
* support batch inputs and usage metadata for Gemini embedding models on Gemini Enterprise API ([2efab95](https://github.com/googleapis/js-genai/commit/2efab9574d810b2b6cbb5eab9abd7f07c08a4e35))


### Bug Fixes

* keep the SDK version bump in release imports ([97e941f](https://github.com/googleapis/js-genai/commit/97e941f2d039e9200c1906930fa4a64ab5e470a5))

## [3.3.0](https://github.com/googleapis/js-genai/compare/v3.2.0...v3.3.0) (2026-11-12)


### Features

* Add `XHIGH` and `xhigh` to `ThinkingLevel` across GenAI SDKs and CLI. ([9f4d0ed](https://github.com/googleapis/js-genai/commit/9f4d0eda4072f8380bc4912aa6db0b91d2c87850))
* Add missing enum values to FinishReason and ReinforcementTuningThinkingLevel ([3a4907d](https://github.com/googleapis/js-genai/commit/3a4907ddbdde4549d0d7306693ba79c34c6356c4))
* **interactions:** add gemini-4-hydrogen to Model enum ([a606282](https://github.com/googleapis/js-genai/commit/a6062824e72ad61d08cff66b0b00596b906add19))

## [3.2.0](https://github.com/googleapis/js-genai/compare/v3.1.0...v3.2.0) (2026-11-11)


### Features

* add the Decisions API (`client.decisions.create`) to the GenAI SDKs ([3712be2](https://github.com/googleapis/js-genai/commit/3712be237dc9ba6d4d5e3fab9306cf1d74216490))
* **environments:** introduce self-hosted BYOS mode, system_instruction, custom_config, and environment_key in SDKs and CLI ([ac855bd](https://github.com/googleapis/js-genai/commit/ac855bd788e25a4b14aeacfe49ffa1c0e9d03040))

## [3.1.0](https://github.com/googleapis/js-genai/compare/v3.0.0...v3.1.0) (2026-11-10)


### Features

* add `gemini-omni-1.2-flash` and make it the `gemini-api video` default ([cd31e9f](https://github.com/googleapis/js-genai/commit/cd31e9f9ea3aac359be9666a37180b5a908b8293))
* Add `proactive_video` to `ProactivityConfig` for the Live API. ([2164fe7](https://github.com/googleapis/js-genai/commit/2164fe72de77aea191c1e43e7d8f346426752c0d))
* add `xhigh` thinking level to Interactions ThinkingLevel ([eff6729](https://github.com/googleapis/js-genai/commit/eff6729f1cedc97167b670625ce6385c294c8208))
* add usage_metadata (including traffic_type) and truncated to EmbedContentResponse for Gemini Enterprise API ([81d42ca](https://github.com/googleapis/js-genai/commit/81d42caa5c24bbb7823538762ba2ef707ba7dad4))
* **interactions:** add gemini-4-carbon and gemini-omni-1.2-flash to Model enum ([d406013](https://github.com/googleapis/js-genai/commit/d406013f9f46384dc53e4729be48923fb9fb3942))

## [3.0.0](https://github.com/googleapis/js-genai/compare/v2.32.0...v3.0.0) (2026-11-06)


### ⚠ BREAKING CHANGES

* **Default Gemini Developer API version is now `v1` (was `v1beta`)** ([3f477bf](https://github.com/googleapis/js-genai/commit/3f477bfbbf26ba596e4ad0469f8c9663b340c872))
  * Clients targeting the **Gemini Developer API** now default to API version `v1` instead of `v1beta`.
  * **No effect on Gemini Enterprise (Vertex AI) defaults:** Clients with `vertexai: true` are **unaffected** by this default change and continue to default to `v1beta1`.
  * **Some models are not available on `v1`, notably:** the `gemini-flash-latest`, `gemini-flash-lite-latest` and `gemini-pro-latest` aliases, and some `-preview` models. They exist only on `v1beta`. To keep using them, use a specific stable model version, or switch back to `v1beta` as shown below.
  * **The Live API and context caching (`caches`) are not available on `v1`.** The Gemini Developer API serves them only on `v1beta`. To keep using them, switch back to `v1beta` as shown below.
  * **How to configure or restore the previous default via environment variable (Node.js):** Set `GOOGLE_GENAI_API_VERSION` (works for both Gemini Developer API and Enterprise / Vertex AI clients when no version is set in code):
    ```bash
    # Restores the beta default ('v1beta' on Gemini Developer API, 'v1beta1' on Enterprise / Vertex AI)
    export GOOGLE_GENAI_API_VERSION=beta

    # Or set an explicit API version string on either platform (e.g. 'v1', 'v1beta', 'v1beta1')
    export GOOGLE_GENAI_API_VERSION=v1beta
    ```
  * **How to set the API version in code:** Pass `apiVersion` (or `httpOptions.apiVersion`) to `GoogleGenAI` (takes precedence over `GOOGLE_GENAI_API_VERSION`):
    ```ts
    import { GoogleGenAI } from '@google/genai';

    const ai = new GoogleGenAI({
      apiVersion: 'v1beta',
    });
    ```

* **Minimum supported Node.js version is now 22 (was 20)** ([7b9fbf0](https://github.com/googleapis/js-genai/commit/7b9fbf06b4bc729be60e433c458a3b80fffee5f0))
  * Following Node.js 20 reaching end-of-life (2026-04-30), `package.json` `engines.node` now requires `>=22.0.0`.
  * There are no runtime API or bundle changes resulting from this bump, and both CommonJS and ESM bundles continue to be published.
  * Users who must remain on Node.js 20 should pin to `@google/genai@^2` (or ignore engine checks if supported by their environment).

* **interactions:** `CodeExecutionResultStep.result` is now typed as `Array<Content> | string` (`CodeExecutionResultStepResult`) instead of `string` ([b36ce99](https://github.com/googleapis/js-genai/commit/b36ce993edaaface54b3c603176f08e7ef057f19)). The JSON and runtime value for text-only results are still a plain `string`, but TypeScript code reading `step.result` as a `string` may need to narrow the union (`typeof step.result === 'string'`).

### Features

* Add `source_text` to `AudioTranscriptionConfig` and `SmartTranscriptionMode`. ([ddb5158](https://github.com/googleapis/js-genai/commit/ddb5158860a255baaa36e6138a501803082150ce))
* Add MALFORMED_RESPONSE to FinishReason ([032d50c](https://github.com/googleapis/js-genai/commit/032d50c8b25a99f8072e76a065076f5f9585c9d6)), refs [#2937](https://github.com/googleapis/js-genai/issues/2937)
* **cli:** use gemini-3.5-transcribe as default model for transcribe command ([df29944](https://github.com/googleapis/js-genai/commit/df2994493dd07c0d9900e7c46e768e525abc6277))
* default Gemini API version to v1 instead of v1beta across SDKs ([3f477bf](https://github.com/googleapis/js-genai/commit/3f477bfbbf26ba596e4ad0469f8c9663b340c872))
* Disable GenerateVideos for Gemini API, update tests/READMEs ([3f65d02](https://github.com/googleapis/js-genai/commit/3f65d021308199fe0af9dd95e8aff4a3b7c89a6c))
* drop support for Node 20; Node.js &gt;=22 is now required ([7b9fbf0](https://github.com/googleapis/js-genai/commit/7b9fbf06b4bc729be60e433c458a3b80fffee5f0))
* **interactions:** add Office and OpenDocument MIME types ([b24cfc2](https://github.com/googleapis/js-genai/commit/b24cfc2212905946f74c86de78c0e13117a23b20))
* **interactions:** support multimodal content in CodeExecutionResultStep.result ([b36ce99](https://github.com/googleapis/js-genai/commit/b36ce993edaaface54b3c603176f08e7ef057f19))
* support GOOGLE_GENAI_API_VERSION environment variable across SDKs ([3f477bf](https://github.com/googleapis/js-genai/commit/3f477bfbbf26ba596e4ad0469f8c9663b340c872))
* update discovery doc ([8be9344](https://github.com/googleapis/js-genai/commit/8be934486e01c6ba50905634d354f02e6ba12311))


### Bug Fixes

* Raise protobufjs and ws minimums to patched versions ([71827d0](https://github.com/googleapis/js-genai/commit/71827d05bdde09fecc05ed177531d3497c6be86a)), refs [#1611](https://github.com/googleapis/js-genai/issues/1611)
* Reject Live.connect() when the WebSocket errors or closes before setup completes ([04eaa81](https://github.com/googleapis/js-genai/commit/04eaa818b75b9870f85470f2646323befa70956b)), refs [#1257](https://github.com/googleapis/js-genai/issues/1257)
* respect configured and default API version for Gemini API file uploads across SDKs ([bdb4e42](https://github.com/googleapis/js-genai/commit/bdb4e42ddfac71e5fdbc53d6d64c8db9956ba966))
* stop emitting array indices in auth token fieldMask ([80e7b3d](https://github.com/googleapis/js-genai/commit/80e7b3d32c1f521ea730671aa4b6cb5518d67312)), refs [#1492](https://github.com/googleapis/js-genai/issues/1492)

## [2.32.0](https://github.com/googleapis/js-genai/compare/v2.31.0...v2.32.0) (2026-10-29)


### Features

* Add support for continuation_token and requires_continuation status ([c7b2fd2](https://github.com/googleapis/js-genai/commit/c7b2fd217981551a4c242b708c713bef132f598c))
* add video upscale task parameter ([54b9b19](https://github.com/googleapis/js-genai/commit/54b9b1951751e411b74ef22ef595ce1977262bc4))
* **interactions:** add automatic_continuation to interactions.create in the TypeScript SDK ([99f1892](https://github.com/googleapis/js-genai/commit/99f1892164d3988a0c2f056a25f122d1652dc3fe))
* **interactions:** declare continuation_ids on Interaction ([9cf3280](https://github.com/googleapis/js-genai/commit/9cf3280ece6eba1a421541dbe79bc930f5ae85d9))
* support video understanding in Gemini Developer API ([7c82322](https://github.com/googleapis/js-genai/commit/7c82322c2b78249d03da308bee2fdaea1bd93202))


### Bug Fixes

* **interactions:** align SDK User-Agent and x-goog-api-client headers ([dda511e](https://github.com/googleapis/js-genai/commit/dda511e175984ea4bb72b2e850ac7b7f520ea66a))

## [2.31.0](https://github.com/googleapis/js-genai/compare/v2.30.0...v2.31.0) (2026-10-22)


### Features

* Add `store` to `GenerateContentConfig` (Gemini Developer API only) and `labels` to `LiveConnectConfig`. ([0b52aa5](https://github.com/googleapis/js-genai/commit/0b52aa5ffad1016e1106c5d0918eb8d0d9c26702))
* add base_voice to PromptedVoice in GAOS SDK ([d62820b](https://github.com/googleapis/js-genai/commit/d62820bb92119c11171cb28ccdd43bb4f6f0734b))
* Add generation_output_config to GenerateContentConfig ([e82a75a](https://github.com/googleapis/js-genai/commit/e82a75a8bfe56529ff2651645b19509199360cbc))
* Add Live API in-session context updates (`send_context_update`) and types across GenAI SDKs. ([177ee68](https://github.com/googleapis/js-genai/commit/177ee684ada5d2fd39450e88a9416b301eaa6ff4))
* include AudioContent, DocumentContent, and VideoContent in FunctionResultSubContent ([aeaed4e](https://github.com/googleapis/js-genai/commit/aeaed4ed17a2e15f29962d390fb2220712fa3b36))
* **sdks:** enable `fixes.openSingleValueEnumsOct2026` across all SDKs ([0059474](https://github.com/googleapis/js-genai/commit/0059474f74758a6f2e9930985b749bc6a7277eb9))
* update discovery doc ([40d6e98](https://github.com/googleapis/js-genai/commit/40d6e98aca99d0a08e9d318da51f5a418c7695da))


### Bug Fixes

* **genai:** raise mid-stream SSE errors and dropped connections consistently across SDKs; add continuation conformance tests ([38f6ebc](https://github.com/googleapis/js-genai/commit/38f6ebcda2c39edc588f4274f4abdd2d41e31e9c))
* **interactions:** sync InteractionSseEventInteractionStatus enum with InteractionStatus ([be6aa9f](https://github.com/googleapis/js-genai/commit/be6aa9fc5d3425d37c96138a9bdc0e7b81ccc080))
* **triggers:** fix agent triggers OpenAPI overlays, numeric fields, and SDK patches ([0e9031d](https://github.com/googleapis/js-genai/commit/0e9031d2e355ead32a274860f1ebb2b066aab0cc))

## [2.30.0](https://github.com/googleapis/js-genai/compare/v2.29.1...v2.30.0) (2026-10-14)


### Features

* **interactions:** add gemini-4-argon to Model enum ([8a3c307](https://github.com/googleapis/js-genai/commit/8a3c3074a6688cc12c9f30c2366089cd94622fd6))


### Bug Fixes

* clear continuation state and preserve prompt feedback when continuation hop returns no candidates ([e63d1f1](https://github.com/googleapis/js-genai/commit/e63d1f184811ac2ddec2a17e206e5a6c1c79ed6e))
* fix the grounding metadata merging for automatic continuation in generate content and generate content stream ([6bfba87](https://github.com/googleapis/js-genai/commit/6bfba8790e9a3a663884db10290b2909b7ca4b0b))
* make continuation streams retry dropped hops, stop on prompt_feedback, and keep real errors in generate_content ([6bdc0d9](https://github.com/googleapis/js-genai/commit/6bdc0d98709df070c935e812bb126dcffaedff97))
* type GeminiNextGen signatures with public, importable names ([ad3fb89](https://github.com/googleapis/js-genai/commit/ad3fb891c91b8b57fee846f3319442150d77d622))

## [2.29.1](https://github.com/googleapis/js-genai/compare/v2.29.0...v2.29.1) (2026-10-13)


### Bug Fixes

* concatenate output_text across multi-step model responses in a turn ([567cc8a](https://github.com/googleapis/js-genai/commit/567cc8a1731850d3d3f22c0f9cf3b0b3664cf79f))

## [2.29.0](https://github.com/googleapis/js-genai/compare/v2.28.0...v2.29.0) (2026-10-13)


### Features

* accumulate streaming continuation usage metadata and expose initialPromptTokenCount ([dbc961f](https://github.com/googleapis/js-genai/commit/dbc961f0294e3fdc9d8fc277b9921bada8f97b90))
* Add `continuation_token` to the Interactions `interaction.status_update` event. ([a93776c](https://github.com/googleapis/js-genai/commit/a93776c9479d69d280ca1d2fc9784a8cebc5417a))
* Add a CONTINUATION_REQUIRED Interaction status ([754f71f](https://github.com/googleapis/js-genai/commit/754f71f0f90d0355f32f100a1c338b008a1c89e1))
* add billable token counts fields ([839ffc2](https://github.com/googleapis/js-genai/commit/839ffc25de12a47a66db10d236d53d59d97d0530))
* Add startOffset/endOffset to Transcription and interimTranscriptTimestampEnabled to RealtimeInputConfig ([bdbf156](https://github.com/googleapis/js-genai/commit/bdbf1560751d333c6391ca5b4a29799af2baef3c))
* Add usage in InteractionStatusUpdate events ([8892aea](https://github.com/googleapis/js-genai/commit/8892aeace095b90805890e0fd5cfa027d87bbc70))
* automatically consume the continuation token ([98637d1](https://github.com/googleapis/js-genai/commit/98637d1f60dd5a02d978aa354d576ce160b5c65c))
* **cli:** update Speakeasy generator to v2.948.0, bump CLI to v0.4.2, and apply CLI overlay fixes ([22d53ec](https://github.com/googleapis/js-genai/commit/22d53ec2f7dc94416fac20bbbf68585712c527c3))


### Bug Fixes

* clear intermediate CONTINUATION finishReason in streaming continuation ([22706af](https://github.com/googleapis/js-genai/commit/22706af4f7d770a64df2aa0557011549380d2350))
* do not record incomplete continuation stream turns in curated chat history ([81c3c49](https://github.com/googleapis/js-genai/commit/81c3c49bd2a86c300b23693327df41382f94e535))
* **gemini-api-cli:** remove unsupported 2.5 and 1.6 models from Interactions model options and CLI examples ([1002720](https://github.com/googleapis/js-genai/commit/1002720893eef0663d020312da552c64d7c5e65e))
* **js:** do not set initial prompt token count for requests that do not use automatic consumption of continuation token ([0885fb9](https://github.com/googleapis/js-genai/commit/0885fb917cba113fcbe4294731473de5be1fc55f))
* **js:** fix streaming continuation edge cases (stale token, AbortError, initialPromptTokenCount) ([f3d10a6](https://github.com/googleapis/js-genai/commit/f3d10a68f010825ebf07b13857012ac78ea92546))
* Raise default HTTP timeouts so long-running requests aren't killed client-side ([10e850c](https://github.com/googleapis/js-genai/commit/10e850c21ab87d00c7e63e7c8afa592c5d407f0e))
* resume streaming generation from the latest checkpoint continuation token on mid-stream errors or cutoffs ([625ac2c](https://github.com/googleapis/js-genai/commit/625ac2c3a663719e57efbf51055a36b1e27a86d8))
* Update EnvironmentConfig.env schema to map keys to EnvVar or string. ([8478e12](https://github.com/googleapis/js-genai/commit/8478e1222137e288fa3eaedbc5111bd090dbf400))

## [2.28.0](https://github.com/googleapis/js-genai/compare/v2.27.0...v2.28.0) (2026-10-07)


### Features

* Support `"allowlist": "disabled"` in environment network config. ([18bc392](https://github.com/googleapis/js-genai/commit/18bc39223fd7f7f31c85ce9c60d3007046c787ee))
* update discovery doc ([4e996fe](https://github.com/googleapis/js-genai/commit/4e996fec6389945d55d04e3a65948a4358eeb34e))

## [2.27.0](https://github.com/googleapis/js-genai/compare/v2.26.0...v2.27.0) (2026-10-02)


### Features

* add `lyria-3.5`, `gemini-omni-1.1-flash`, and `gemini-omni-flash-preview` to Interactions `Model` enum ([4ce63d1](https://github.com/googleapis/js-genai/commit/4ce63d11497cc86567ecc7e44677cd687f28deac))
* support continuation_token in Interactions ([a888ad7](https://github.com/googleapis/js-genai/commit/a888ad73abda6a64dfb140599438afca1033ee2f))

## [2.26.0](https://github.com/googleapis/js-genai/compare/v2.25.0...v2.26.0) (2026-10-01)


### Features

* support continuation_token in GenerateContent ([ac628c5](https://github.com/googleapis/js-genai/commit/ac628c57aaf5ed6b5e2f08aed68731edb18100fc))

## [2.25.0](https://github.com/googleapis/js-genai/compare/v2.24.0...v2.25.0) (2026-09-30)


### Features

* add gcs_metrics_uri for exporting tuning job metrics. ([bc085fb](https://github.com/googleapis/js-genai/commit/bc085fbd32e00bf8355ff5f6c63d1ef7eb9ec686))
* Add Gemini 3.8 Flash TTS and Gemini 3.8 Flash Lite TTS models to SDKs ([b12dad0](https://github.com/googleapis/js-genai/commit/b12dad09079feee92bc843be0965543baa1ec88d))
* **genai-sdk:** Add environments dedicated module and from_environment support ([4d7e80b](https://github.com/googleapis/js-genai/commit/4d7e80b03dda3b9104649cb69bd8471f52f0c207))
* include labels for LiveClientSetup ([d4bcdad](https://github.com/googleapis/js-genai/commit/d4bcdad45f105a7b4c035872406c04e2d42d63d4))
* support labels for Gemini API GenerateContent ([71c3997](https://github.com/googleapis/js-genai/commit/71c3997f7ede070a6ff6aa7062920efaa7eb21de))


### Bug Fixes

* use `CreateAgentInteraction` for `Trigger.interaction` and `TriggerCreateParams.interaction` ([c4341e1](https://github.com/googleapis/js-genai/commit/c4341e113281426e15c5a3bda4bbbd60c10d26b1))

## [2.24.0](https://github.com/googleapis/js-genai/compare/v2.23.0...v2.24.0) (2026-09-22)


### Features

* add sample_audio to Voice in GAOS SDK ([d001d18](https://github.com/googleapis/js-genai/commit/d001d18f86d67d0799d9dc5a1283b630811ee101))
* add Voices API resource to GAOS SDK ([f97113f](https://github.com/googleapis/js-genai/commit/f97113fbbd59f79178be1878c3096899cc1e4ec0))
* expose SpeechMetadata, VoiceConfig.voice, and SpeechAnnotation in public GenAI SDKs ([19b7858](https://github.com/googleapis/js-genai/commit/19b78588251040c6dc098485502d1c7cde2da89a))
* support field.value_field syntax for map add_union_value annotations. ([51d701a](https://github.com/googleapis/js-genai/commit/51d701aacba529cdaac9a30345d33318fb6bb0d5))
* update discovery doc ([42f9716](https://github.com/googleapis/js-genai/commit/42f971635d4b4d976d216e691a90f2a907b3965f))
* wire voice into sdk ([08b568e](https://github.com/googleapis/js-genai/commit/08b568e8028e373278685d4cb1899773cd7fd530))


### Bug Fixes

* sanitize path parameter descriptions in GAOS OpenAPI generation ([1567962](https://github.com/googleapis/js-genai/commit/15679623eb35393cdf5aa57a22d306494e380d64))

## [2.23.0](https://github.com/googleapis/js-genai/compare/v2.22.0...v2.23.0) (2026-09-16)


### Features

* add credential APIs resource to gaos. ([0e6410b](https://github.com/googleapis/js-genai/commit/0e6410ba86a95e96e9867b728efc865ca14d94d8))
* Add RetrievalCallStep and RetrievalResultStep to interactions schema and SDKs. ([d03d569](https://github.com/googleapis/js-genai/commit/d03d56902e75d11e55d89194346cf6deae6d518e))
* implement environments files upload and download across Python and TypeScript SDKs ([3a4c512](https://github.com/googleapis/js-genai/commit/3a4c5120217e92348912d698eff4f6e61f53f6f0))
* support custom fetch in HttpOptions ([01897b3](https://github.com/googleapis/js-genai/commit/01897b33eecdbcefbe8e4f83eb336735a2a464b6))
* wire credential APIs resource to sdk. ([280da75](https://github.com/googleapis/js-genai/commit/280da75a277e2964cbf1dfb8d31400b69aeeed21))

## [2.22.0](https://github.com/googleapis/js-genai/compare/v2.21.0...v2.22.0) (2026-09-10)


### Features

* Add from_environment support for environment copying ([01ed17e](https://github.com/googleapis/js-genai/commit/01ed17e245d0b5c5293acdf146b6be252ea70ffd))


### Bug Fixes

* Add [@ts-ignore](https://github.com/ts-ignore) before optional MCP imports in declaration files ([7b5ef39](https://github.com/googleapis/js-genai/commit/7b5ef39e3d69da292890decd5093629533609ef9))
* Remove unused field from FunctionResultDelta ([aeb7453](https://github.com/googleapis/js-genai/commit/aeb745302671ac0b70d48a4b4415952f12970a76))
* Repair node fallback manifest and complete web entries ([0f59bf8](https://github.com/googleapis/js-genai/commit/0f59bf8317bbf782d232c3700d48cd8f5cbaffb5))

## [2.21.0](https://github.com/googleapis/js-genai/compare/v2.20.0...v2.21.0) (2026-09-02)


### Features

* Add Gemini 3.8 Flash model to SDKs and update Flash model descriptions ([4a969fe](https://github.com/googleapis/js-genai/commit/4a969feeb938d05faa8389a476a268c1649a7695))

## [2.20.0](https://github.com/googleapis/js-genai/compare/v2.19.0...v2.20.0) (2026-08-31)


### Features

* Add support for the audio/webm MIME type. ([b0e3c5f](https://github.com/googleapis/js-genai/commit/b0e3c5f54bbddd875eaa88c699f1b85d5a55918f))
* Add translation_config SDK support for GEAP. ([3e1d923](https://github.com/googleapis/js-genai/commit/3e1d923ef914812c1d209aa2e5461a717d03a081))
* add Video Understanding support to the Interactions API ([6ddbeba](https://github.com/googleapis/js-genai/commit/6ddbeba6c3836378f58351e6885f5141aab0c1e7))


### Bug Fixes

* Don't set redundant Content-Length on file upload requests ([2f5cc7a](https://github.com/googleapis/js-genai/commit/2f5cc7a00852608a46ffa3bd8cab5d02783810d6))
* Don't set redundant Content-Length on file upload requests ([2f5cc7a](https://github.com/googleapis/js-genai/commit/2f5cc7a00852608a46ffa3bd8cab5d02783810d6)), refs [#1718](https://github.com/googleapis/js-genai/issues/1718)
* expose ProcessingCallStep and ProcessingResultStep in Interactions SDK ([b6f8db5](https://github.com/googleapis/js-genai/commit/b6f8db553449199ebba1678dbb0936300e982990))
* Quote setupComplete key in LiveClientMessage ([4467faf](https://github.com/googleapis/js-genai/commit/4467fafb08948863889f7e87917d311ed39c0884))

## [2.19.0](https://github.com/googleapis/js-genai/compare/v2.18.0...v2.19.0) (2026-08-25)


### Features

* Add AudioTranscriptionConfigMode ([c0a37de](https://github.com/googleapis/js-genai/commit/c0a37de9102c1054c2bf9fa2cd3d8b6a4c41fd42))
* add environment files support and scotty file download helper ([0d6ee9d](https://github.com/googleapis/js-genai/commit/0d6ee9d8e2690e541d12b72205272bba0c33b209))
* Add TYPE_JPEG2000 to VideoContent.MimeType enum ([41da204](https://github.com/googleapis/js-genai/commit/41da2043cce07211f793647d57d119e04ff2ef48))


### Performance Improvements

* Keep the Buffer in the Node tokenizer platform, ~2x faster model parse ([11d804a](https://github.com/googleapis/js-genai/commit/11d804a88fc0ce260d6e4ab80ced4e54d34201ed))

## [2.18.0](https://github.com/googleapis/js-genai/compare/v2.17.1...v2.18.0) (2026-08-19)


### Features

* Add `mode` enum (`VERBATIM`, `SMART`) to `AudioTranscriptionConfig` and `TranscriptionConfig`. ([4c5208b](https://github.com/googleapis/js-genai/commit/4c5208baa923cecea897b7b4fdc9de5e49555709))
* Add enable_data_retention to ToolParallelAiSearch, Add step_count to ReinforcementTuningHyperParameters, Add BidiGenerateContentSetup ([f52c208](https://github.com/googleapis/js-genai/commit/f52c20858c1bf6c7892192bc41cfc027d30b57ab))
* Add IDLE state to live connection status enum and mark REQUIRES_ACTION as deprecated. ([2f110f2](https://github.com/googleapis/js-genai/commit/2f110f23372cf2ea52452fe57ddf3a4e30833857))
* add video resolution and extension task parameters ([39b2a2d](https://github.com/googleapis/js-genai/commit/39b2a2dea4c5ff75c1754581b213b9d480504e7d))


### Bug Fixes

* fix examples ([3f631be](https://github.com/googleapis/js-genai/commit/3f631be857d0faec43012c2510ce17caea5bffe8))

## [2.17.1](https://github.com/googleapis/js-genai/compare/v2.17.0...v2.17.1) (2026-08-13)


### Bug Fixes

* Add gemini-3.7-flash ([c495e82](https://github.com/googleapis/js-genai/commit/c495e82719486d90561eeb7dc476b9fbaa26077b))

## [2.17.0](https://github.com/googleapis/js-genai/compare/v2.16.0...v2.17.0) (2026-08-12)


### Features

* Add interaction_status to LiveServerContent ([4489991](https://github.com/googleapis/js-genai/commit/4489991a7c40b22dff75348748048b0b14ac687e))
* **api:** make the deferred service tier publicly available on Vertex ([9dafee9](https://github.com/googleapis/js-genai/commit/9dafee9cd0f6089221bce5269dbd53fe7fa69806))
* Make speech_config a structured object. ([9c90665](https://github.com/googleapis/js-genai/commit/9c9066594a57bda7ee417d79f8ef15c8ed0b333d))

## [2.16.0](https://github.com/googleapis/js-genai/compare/v2.15.0...v2.16.0) (2026-08-06)


### Features

* Add the Gemini Robotics ER 2 Preview model ([5647ced](https://github.com/googleapis/js-genai/commit/5647cedfcf3fc5f862b01fb908d6aae267d8bb91))
* Add TOO_MANY_TOOL_CALLS to FinishReason enum. ([a7fa568](https://github.com/googleapis/js-genai/commit/a7fa5683bc86a3edce347f6259fca8face0df3a4))
* Add top-level errors array to Interaction resource (iAPI) ([b9dfd81](https://github.com/googleapis/js-genai/commit/b9dfd814a16ae985685ebcf5cb99a82625167142))
* Make HttpOptions.timeout a per-attempt deadline in the JS GenAI SDK. ([8268806](https://github.com/googleapis/js-genai/commit/8268806b3090834870ca6b901bdf289415425bac))


### Bug Fixes

* Add propertyOrdering auto-population for ResponseSchema and ResponseJsonSchema for Dotnet SDK ([e26542f](https://github.com/googleapis/js-genai/commit/e26542fc58f832e0b88affab5c266fd0c469d01c))

## [2.15.0](https://github.com/googleapis/js-genai/compare/v2.14.0...v2.15.0) (2026-07-30)


### Features

* add environment resource ([2c911be](https://github.com/googleapis/js-genai/commit/2c911befbf839fc250a296783cbedbd3b668a9f7))
* Support GoogleMaps Tool grounding_types places and routing ([52655c1](https://github.com/googleapis/js-genai/commit/52655c192848942d2d866c3b256de27c94583f78))
* Support per-request retryOptions in the JS GenAI SDK API Client ([124b606](https://github.com/googleapis/js-genai/commit/124b606bc5be0d5e70673dc28e16e739c9a25d7c))
* Wire environment service into genai sdk ([70d7938](https://github.com/googleapis/js-genai/commit/70d79389536821f1323ae5016f63ee95afa6b48a))

## [2.14.0](https://github.com/googleapis/js-genai/compare/v2.13.0...v2.14.0) (2026-07-28)


### Features

* [GenerateContentConfig] Add GenerationConfig.audio_transcription_config and Part.audio_transcription. ([4b2e67a](https://github.com/googleapis/js-genai/commit/4b2e67aebbb713321c095ccad34618f2a98fdd7d))
* Add flat `language_codes` field to `AudioTranscriptionConfig`. ([cc808eb](https://github.com/googleapis/js-genai/commit/cc808ebcbe76beb8e54fd5ca24ac358643104853))
* Allow api key + proj/location for enterprise mode ([9c0540a](https://github.com/googleapis/js-genai/commit/9c0540a26694e6a2896a433e43d1bac963af10e5))


### Bug Fixes

* add deprecation warnings to Imagen generate_images, edit_images, generate_videos (if using prompt/text/image args), LiveConnectConfig.GenerationConfig which will be removed in the next major version ([bb66101](https://github.com/googleapis/js-genai/commit/bb6610199a76f7a99e28ed77974e6a3af21a52b1))

## [2.13.0](https://github.com/googleapis/js-genai/compare/v2.12.0...v2.13.0) (2026-07-21)


### Features

* A new field `custom_vocabulary` is added to message `.google.cloud.aiplatform.v1beta1.BidiGenerateContentSetup` ([f32ec0a](https://github.com/googleapis/js-genai/commit/f32ec0a10d895db324c4facdd5330d8989f7564f))
* add model selector ([b5d70da](https://github.com/googleapis/js-genai/commit/b5d70da1bd9721866611eedab05668d46a3077f6))
* **interaction-api:** add queued status to interaction proto ([1b7dd39](https://github.com/googleapis/js-genai/commit/1b7dd395dfe167f3de89d1c7bf88af8a41f03873))
* make ASR fields public in v1main and Interactions ([08ef3eb](https://github.com/googleapis/js-genai/commit/08ef3ebf4e13519a66c9308ad1f9ca39f24374ce))

## [2.12.0](https://github.com/googleapis/js-genai/compare/v2.11.0...v2.12.0) (2026-07-15)


### Features

* Add AntigravityAgentConfig to OpenAPI schema overlays and regenerate SDKs. ([872aa26](https://github.com/googleapis/js-genai/commit/872aa26613861a4b0455fdef4ab07c02004ebb73))
* Add history config. ([8666bc2](https://github.com/googleapis/js-genai/commit/8666bc21941e440d30b8c34146168bbe9984117e))
* Add support for preserve custom headers for gaos ([f96662a](https://github.com/googleapis/js-genai/commit/f96662afee3a47c575c1b34a059c858953b83b62))
* add trigger resource ([43e0137](https://github.com/googleapis/js-genai/commit/43e0137aa4784a04db4b413905c600118cc27eb2))
* Add Triggers resource to GoogleGenAI client. ([8d520cd](https://github.com/googleapis/js-genai/commit/8d520cd130c2a16a6340651f16964045bb2fa544))
* **interactions:** add CodeMenderAgentConfig ([4469a85](https://github.com/googleapis/js-genai/commit/4469a85cd23dea1fb705b25e9077a59cd56c7b95))
* Populate per-modality prompt token count in embedding responses for gemini-embedding-2 ([163bf72](https://github.com/googleapis/js-genai/commit/163bf727e21c066a983e391884aedea4a6e4dd09))

## [2.11.0](https://github.com/googleapis/js-genai/compare/v2.10.0...v2.11.0) (2026-07-09)


### Features

* Add environment_id in network config ([85fe0a5](https://github.com/googleapis/js-genai/commit/85fe0a5bef70c507ba8641016eca5f10359cbac1))
* Add response_format and Translation_config in GenerationConfig ([3f3b7bc](https://github.com/googleapis/js-genai/commit/3f3b7bc5179d0252470e7a6e87519ff894464a7e))
* add retrieval result step and new fields to maps and search results ([ecfdc69](https://github.com/googleapis/js-genai/commit/ecfdc69cffe071e5841c562cacac0d4574a86303))
* Add Tool.exa_ai_search for Gemini Enterprise API ([3f3b7bc](https://github.com/googleapis/js-genai/commit/3f3b7bc5179d0252470e7a6e87519ff894464a7e))
* support Function declarations during Agent Creation ([824badf](https://github.com/googleapis/js-genai/commit/824badf72b009e72696e3ce5bd39d99e6f17888c))
* voice consent signature types across all SDK languages. ([5fb5354](https://github.com/googleapis/js-genai/commit/5fb5354de34e8fe394c92ad279bd07e756328005))


### Bug Fixes

* **interactions:** accept both dict and list[dict] for transform ([67d2f68](https://github.com/googleapis/js-genai/commit/67d2f683643946e512875065f98bf9b8d628bc61))


### Code Refactoring

* **interactions:** remove cached_content, presence_penalty, and frequency_penalty; expose safety_settings and labels ([0f414be](https://github.com/googleapis/js-genai/commit/0f414be2babac4e5d94a23a1880b898cfc5919d4))

## [2.10.0](https://github.com/googleapis/js-genai/compare/v2.9.0...v2.10.0) (2026-06-24)


### Features

* [Interactions] Add ComputerUse.disabled_safety_policies ([a2ca95c](https://github.com/googleapis/js-genai/commit/a2ca95cb81230ac371864914d2ad655c3f83c7bb))
* [Models] Add ComputerUse.disabled_safety_policies ([3618023](https://github.com/googleapis/js-genai/commit/3618023147fe8ba63a9ecfa00253ab489e74aba8))
* add usage fields for steps ([048db9a](https://github.com/googleapis/js-genai/commit/048db9a660d6cb7107212baab64e694db8498dfc))
* add video generation and response format parameters. ([84e795c](https://github.com/googleapis/js-genai/commit/84e795cf4add4ca9dffe47828d6528e19d684d54))

## [2.9.0](https://github.com/googleapis/js-genai/compare/v2.8.0...v2.9.0) (2026-06-19)


### Features

* Add audioOffset to VoiceActivity ([3bc7d42](https://github.com/googleapis/js-genai/commit/3bc7d423019bcc19c408ffcd21193b1f06677a3e))
* Add interimInputTranscription to LiveServerContent ([3bc7d42](https://github.com/googleapis/js-genai/commit/3bc7d423019bcc19c408ffcd21193b1f06677a3e))
* Add LanguageAuto, LanguageHints, and adaptationPhrases to AudioTranscriptionConfig ([3bc7d42](https://github.com/googleapis/js-genai/commit/3bc7d423019bcc19c408ffcd21193b1f06677a3e))
* Add ServiceTier to UsageMetadata ([1f44b04](https://github.com/googleapis/js-genai/commit/1f44b04ec6572676e434c5adb4ee34f6c4be27aa))
* expose Computer Use API fields ([da54ea4](https://github.com/googleapis/js-genai/commit/da54ea4c5ac918b7e2039156ef08bf8825c3930d))
* **interaction-api:** Add presence_penalty, frequency_penalty, and cached_content to models.proto ([2740a42](https://github.com/googleapis/js-genai/commit/2740a4298ccb0bc5bad7b81afdd70affe52ebbe2))
* **interaction-api:** Rename usage to total_usage in StreamMetadata. ([b72db47](https://github.com/googleapis/js-genai/commit/b72db47154cfafd68d0d68aa73a1d73a6a95dd02))
* introduce gaos sdk libs ([bfac5d4](https://github.com/googleapis/js-genai/commit/bfac5d4945081f121e8023a67acbb21a0b5a7a2a))


### Miscellaneous Chores

* Configure 2.9.0 as the next release ([e9968c6](https://github.com/googleapis/js-genai/commit/e9968c637c410a2297ebd6f0d6050c572068687a))
* Configure a 2.9.0-rc.0 prerelease ([ae612ec](https://github.com/googleapis/js-genai/commit/ae612ec26c46a74dca8f6118d69191a0dc5912f7))

## [2.8.0](https://github.com/googleapis/js-genai/compare/v2.7.0...v2.8.0) (2026-06-03)


### Features

* Add Agent Platform MCP support to async generate_content ([baeaeaa](https://github.com/googleapis/js-genai/commit/baeaeaa5ae89f9f0a987a8cac5ef61703593fbc4))
* Add transcription language code. ([d2981d6](https://github.com/googleapis/js-genai/commit/d2981d6c94e10f4b65d225e637e605b533c9a9d7))
* Add TranslationConfig for live translation. ([8c44240](https://github.com/googleapis/js-genai/commit/8c44240f961708cfde6f2201af2175a0239ef490))
* Support ReinforcementTuning in GenAI SDK including ValidateReward API method. ([36f0bfb](https://github.com/googleapis/js-genai/commit/36f0bfb710ba954983de1fd786c89ed8fe887ce9))

## [2.7.0](https://github.com/googleapis/js-genai/compare/v2.6.0...v2.7.0) (2026-05-27)


### Features

* Add Skill Registry ListSkills and DeleteSkill to SDK ([d75582a](https://github.com/googleapis/js-genai/commit/d75582ad9bd04b071c4eea003df80b417070fd87))
* additional computer_use field support for vertex. ([54a692b](https://github.com/googleapis/js-genai/commit/54a692b372fe6d5ab1340cd3ae4ea02a3a59e85c))
* **interaction-api:** Allow "text/csv" as a supported document mime type for Interaction API. ([3cc830e](https://github.com/googleapis/js-genai/commit/3cc830e592d9c3185f0b9c15ed36de7581e0a5d5))
* **interaction-api:** Enable BigQuery tool in Deep Research config. ([58c8c7e](https://github.com/googleapis/js-genai/commit/58c8c7e57b8454469e0f33a873432b892ef3ffc1))
* Support Reinforcement Tuning in GenAI SDK ([418cc35](https://github.com/googleapis/js-genai/commit/418cc35c62af073dc41169df09884bfdcd25b4b8))

## [2.6.0](https://github.com/googleapis/js-genai/compare/v2.5.0...v2.6.0) (2026-05-21)


### Features

* add `enable_prompt_injection_detection` for Computer Use feature for the Gemini API. ([f780f3c](https://github.com/googleapis/js-genai/commit/f780f3c6dcbf311b8712a8d2bda2b1cee38d3067))
* Add budget_exceeded status ([1e97bd0](https://github.com/googleapis/js-genai/commit/1e97bd0ab7791f6140b24d3a4457c097dd2d48a0))
* Add gemini-3.5-flash ([1e97bd0](https://github.com/googleapis/js-genai/commit/1e97bd0ab7791f6140b24d3a4457c097dd2d48a0))
* add new fields ([b78eeee](https://github.com/googleapis/js-genai/commit/b78eeee55607797a1bb14d41e648dacab863a7d2))

## [2.5.0](https://github.com/googleapis/js-genai/compare/v2.4.0...v2.5.0) (2026-05-20)


### Features

* Add Gemini 3.5 Flash model to options ([fcf26e3](https://github.com/googleapis/js-genai/commit/fcf26e386d4c8586047b64ecb0f01705d7a0a43e))

## [2.4.0](https://github.com/googleapis/js-genai/compare/v2.3.0...v2.4.0) (2026-05-17)


### Features

* support Agent and Environment APIs. ([b0d9d2b](https://github.com/googleapis/js-genai/commit/b0d9d2b84b3f94ba710b30b8a993cb7d23a10d35))


### Bug Fixes

* output_text for turns that don't end with text. ([1a3d94f](https://github.com/googleapis/js-genai/commit/1a3d94f81574256e2f9e72af6bd5273f44d9fe2f))

## [2.3.0](https://github.com/googleapis/js-genai/compare/v2.2.0...v2.3.0) (2026-05-15)


### Features

* interaction.{output_text,output_image,output_audio,output_video} ([0188233](https://github.com/googleapis/js-genai/commit/0188233bc1a18033f0a2a8bb228c04181a05dbad))

## [2.2.0](https://github.com/googleapis/js-genai/compare/v2.1.0...v2.2.0) (2026-05-12)


### Features

* Added missing FunctionCallResultDelta type and `arguments` field to the ArgumentDelta type ([f76138b](https://github.com/googleapis/js-genai/commit/f76138b5368fa3f6418e84214493fb874e748fea))

## [2.1.0](https://github.com/googleapis/js-genai/compare/v2.0.1...v2.1.0) (2026-05-12)


### Features

* Add gemini-3.1-flash-lite to model options ([b0664e1](https://github.com/googleapis/js-genai/commit/b0664e105ef1c52643066d7e1b10080573daff89))
* Add parameters to video response_format. ([207c8f8](https://github.com/googleapis/js-genai/commit/207c8f8b7c4823e5fc43a3e347784bc16e599a4e))
* Introduce Server Side tools deltas ([2e56d41](https://github.com/googleapis/js-genai/commit/2e56d41124066c154fbade2750c32a29fd73aa08))
* support Blocking FunctionCall in Live API in AgentPlatform (Vertex) ([6bd8e7d](https://github.com/googleapis/js-genai/commit/6bd8e7d4ec95ed0e7f445ee05e97cea54dcb421a))
* Add support for Vertex-lyria models lyria-3-pro-preview & lyria-3-clip-preview ([f9af7410](https://github.com/googleapis/js-genai/commit/f9af7410e1a601b5bf685d05f317458aaf6de419))

### Bug Fixes

* Steps is not optional ([6fb5386](https://github.com/googleapis/js-genai/commit/6fb5386892879a7b88e93cf413c127c12c9888fd))

## [2.0.1](https://github.com/googleapis/js-genai/compare/v2.0.0...v2.0.1) (2026-05-09)


### Bug Fixes

* Update response_format field names to snake_case. ([26af549](https://github.com/googleapis/js-genai/commit/26af54931a5881c125324df23d1834f7cba6fac8))

## [2.0.0](https://github.com/googleapis/js-genai/compare/v1.52.0...v2.0.0) (2026-05-07)


### ⚠ BREAKING CHANGES - Interactions Only

Note: The breaking changes are only in interactions. `GenerateContent` usage in unaffected.
Refer to https://ai.google.dev/gemini-api/docs/interactions-breaking-changes-may-2026 for details

* Add steps for interactions ([c0814c4](https://github.com/googleapis/js-genai/commit/c0814c4ab1cfe7cdfc7bf77e3c9ceec79695dc37))
* Deprecate legacy response_format and publish new polymorphic field. ([68a6809](https://github.com/googleapis/js-genai/commit/68a68093288c6ac505c32ee0aed0ec013aa4f7a5))
* Rename SSE events to interaction.created and interaction.completed ([d1b836b](https://github.com/googleapis/js-genai/commit/d1b836bb8407e38908f8894c673c5f70e6af86d8))

### Bug Fixes

* timeout not functioning ([850f680](https://github.com/googleapis/js-genai/commit/850f680d1c6430495f4ab8fc98dde70a0fc49ca8))

## [1.52.0](https://github.com/googleapis/js-genai/compare/v1.51.0...v1.52.0) (2026-05-04)


### Features

* [Python] Multimodal file search ([e626bef](https://github.com/googleapis/js-genai/commit/e626bef1a780a54b5b3fe04f062adf708335bd58))
* Multimodal file search ([54caf6b](https://github.com/googleapis/js-genai/commit/54caf6bd4683939f3f3b6844252e5a19a90e7e9a))

## [1.51.0](https://github.com/googleapis/js-genai/compare/v1.50.1...v1.51.0) (2026-04-29)


### Features

* [Interactions] Add FileCitation.{custom_metadata,media_id,page_number} ([9e08ba9](https://github.com/googleapis/js-genai/commit/9e08ba923452a7028931ba4d054290115514578e))
* Add `output_info` to `BatchJob` ([5327c60](https://github.com/googleapis/js-genai/commit/5327c605960c1e06ff987d488082704bdbae597a))
* Add gemini-3.1-flash-tts-preview model to options ([35c941b](https://github.com/googleapis/js-genai/commit/35c941b024f7bff50fdcf155dda409d977b1cfcb))
* Add ImageResizeMode for GenerateVideos ([faa1088](https://github.com/googleapis/js-genai/commit/faa1088785f0a733b9b65af9f78229f464a9f4c3))
* Add new Gemini Deep Research agent models ([6f83a05](https://github.com/googleapis/js-genai/commit/6f83a0533f6c9ea7cd97e218f313ebfbd77323ad))
* Add Vertex Dataset input and output options for batch jobs ([6aa848e](https://github.com/googleapis/js-genai/commit/6aa848e9be75843821ba44db1e9947e4ee9cf899))
* **interaction-api:** Add grounding tool usage breakdown to Interaction Usage. ([e1c31ad](https://github.com/googleapis/js-genai/commit/e1c31ad0853be56ba0cddabe8eceb208eaf5c2a4))
* introduce enterprise flag and GOOGLE_GENAI_USE_ENTERPRISE env var ([cf7ad52](https://github.com/googleapis/js-genai/commit/cf7ad529f2b0d5b228ea238660f88df61305eacd))
* Replace the more ambiguous rate field with sample_rate. ([6c80464](https://github.com/googleapis/js-genai/commit/6c804649ec721d9e8ac20922252183eec5b57dc9))

## [1.50.1](https://github.com/googleapis/js-genai/compare/v1.50.0...v1.50.1) (2026-04-14)


### Bug Fixes

* Refactor Webhook types in GenAI SDKs for easier useage ([5100abc](https://github.com/googleapis/js-genai/commit/5100abc2cec39c29a297545fe89a22b9ba2149bf))
* Rename `webhooks.retrieve` to `webhooks.get`. ([db6e771](https://github.com/googleapis/js-genai/commit/db6e771cc3b6da984e7fe71ca7cc722303ee6a3b))

## [1.50.0](https://github.com/googleapis/js-genai/compare/v1.49.0...v1.50.0) (2026-04-13)


### Features

* Add "eu" as a supported service location for Vertex AI platform. ([2493f9c](https://github.com/googleapis/js-genai/commit/2493f9c6d10817766a22bb45eb65468b95f7ae87))
* Add DeepResearchAgentConfig fields ([3615ca2](https://github.com/googleapis/js-genai/commit/3615ca2063f65b313f9963b6f47a67be320a0edd))
* Add Live Avatar new fields ([6a0ff96](https://github.com/googleapis/js-genai/commit/6a0ff9699ebea6cd517834e43d23bcb362f04aa8))
* Add support for new audio MIME types: opus, alaw, and mulaw ([7137f13](https://github.com/googleapis/js-genai/commit/7137f13069bb65501b7816efb96924c40c2977cd))
* add webhook and webhookConfig for js and python sdk ([0f89605](https://github.com/googleapis/js-genai/commit/0f8960591f5f6359558bd9aedd868e4747eb6834))
* Add webhook_config to batches.create() and models.generate_videos() ([894bc93](https://github.com/googleapis/js-genai/commit/894bc937de0fdacc018bbf585cdbb75daaa7f943))
* Wire the webhook into python and js client. ([b6c5d18](https://github.com/googleapis/js-genai/commit/b6c5d189bc0ae98550c45333c5e7a9bc43648dd3))

## [1.49.0](https://github.com/googleapis/js-genai/compare/v1.48.0...v1.49.0) (2026-04-08)


### Features

* Introduce TYPE_L16 audio content and optional fields. ([c62cb9a](https://github.com/googleapis/js-genai/commit/c62cb9a1025990ef52adf3fb5d379e180c27eb36))

## [1.48.0](https://github.com/googleapis/js-genai/compare/v1.47.0...v1.48.0) (2026-03-31)


### Features

* Support dedicated TextAnnotationDelta for streaming tool responses ([89552ba](https://github.com/googleapis/js-genai/commit/89552baa732f41a8d733893ccccb8dd00cd9d27f))


### Bug Fixes

* Fix service_tier enums. ([9bdc2ae](https://github.com/googleapis/js-genai/commit/9bdc2ae519e7e34af48593b69093b703f3871f15))

## [1.47.0](https://github.com/googleapis/js-genai/compare/v1.46.0...v1.47.0) (2026-03-27)


### Features

* Add custom_metadata to FileSearchResult. ([083a1e3](https://github.com/googleapis/js-genai/commit/083a1e3c22731c1712d7caab2f5d1323ca8779ad))
* Add labels field to Veo configs ([930c9c3](https://github.com/googleapis/js-genai/commit/930c9c351fa7b126401ac8781f333c3647f2eb9b))
* Add mime type for Audio content ([1ad80c6](https://github.com/googleapis/js-genai/commit/1ad80c6a0ba17359a94cc8e5a21132917faaebc8))
* Add model_status to GenerateContentResponse (Gemini API only) ([5e1110d](https://github.com/googleapis/js-genai/commit/5e1110d9cb3856116378ab101ad19631043edf8f))
* Add part_metadata in Part (Gemini API only) ([5e1110d](https://github.com/googleapis/js-genai/commit/5e1110d9cb3856116378ab101ad19631043edf8f))
* Add service tier for interactions. ([406de38](https://github.com/googleapis/js-genai/commit/406de389d89fc858c87ed0c9109e970eefb0896b))
* Add service tier to GenerateContent. ([0bfe800](https://github.com/googleapis/js-genai/commit/0bfe8002b3342f7fce6b4e127599244807c0f427))
* Add support for more image and audio MIME types in Interactions content ([baadbfd](https://github.com/googleapis/js-genai/commit/baadbfdb2e0a88e6817743b94d3c415c65fb7a2b))
* Add supported models to the ModelOptions ([94642b6](https://github.com/googleapis/js-genai/commit/94642b6cb49b9d256c17bc66ccb8147dd5517d56))
* **genai:** add TURN_INCLUDES_AUDIO_ACTIVITY_AND_ALL_VIDEO to TurnCoverage ([fdacac2](https://github.com/googleapis/js-genai/commit/fdacac271688ca03d6b942a3eb9440c7f6e272ea))
* support hyperparameters in distillation tuning ([716e021](https://github.com/googleapis/js-genai/commit/716e02112698f884e6e707286c826b7dcc8453ce))
* Support rendered_parts in GroundingSupport ([5e1110d](https://github.com/googleapis/js-genai/commit/5e1110d9cb3856116378ab101ad19631043edf8f))


### Bug Fixes

* support us region routing ([d391cff](https://github.com/googleapis/js-genai/commit/d391cff084b2fb433ae7f93b808d47f66a2bc488))

## [1.46.0](https://github.com/googleapis/js-genai/compare/v1.45.0...v1.46.0) (2026-03-17)

### Breaking changes

* [Interactions] Breaking change to Interactions API to refactor TextContent annotations to use specific citation types ([9fa8b1d](https://github.com/googleapis/js-genai/commit/9fa8b1db3177d6baeab486b667652b639f08bdb1))
* [Interactions] Breaking change for Interactions, rename ContentDelta unions. ([917f24f](https://github.com/googleapis/js-genai/commit/917f24fe55270d02cb004e6b85f2c090caa9bfe6))
* [Interactions] Breaking change to Interactions API to rename rendered_content to search_suggestions ([cc6bd38](https://github.com/googleapis/js-genai/commit/cc6bd38a2b2dd7fcea93c561dd5f397433e52393))


### Features

* [Interactions] Add and update 'signature' fields for tool call/result content types. ([e73ca5b](https://github.com/googleapis/js-genai/commit/e73ca5be5339dfac04d0b75f20f8656b4b6bf46e))
* [Interactions] Support Google Maps in Interactions ([d0593e3](https://github.com/googleapis/js-genai/commit/d0593e31bf500a18890dacc4dc2628da051f36af))
* Support include_server_side_tool_invocations for genai. ([c627d6f](https://github.com/googleapis/js-genai/commit/c627d6f1ce21eddc4beb13c719cbd6dda0c6c58d))


### Bug Fixes

* Quote `functionResponses` key in LiveClientMessage ([9740426](https://github.com/googleapis/js-genai/commit/9740426bb076b1f3debaf6ab55b8c17102e5f1ca))


## [1.45.0](https://github.com/googleapis/js-genai/compare/v1.44.0...v1.45.0) (2026-03-12)


### Features

* Add inference_generation_config to EvaluationConfig for Tuning ([b4ac722](https://github.com/googleapis/js-genai/commit/b4ac722b0225ef3f06b82f5dcb19d423efe63599))
* enable language code for audio transcription config in Live API for Vertex AI ([67f39ec](https://github.com/googleapis/js-genai/commit/67f39ec0079b5b027a5364b5ffdc59ccd5c2fe4f))

## [1.44.0](https://github.com/googleapis/js-genai/compare/v1.43.0...v1.44.0) (2026-03-04)


### Features

* Add gemini-3.1-flash-image-preview model ([175603b](https://github.com/googleapis/js-genai/commit/175603bacbc593a437264f807a411143cdccbd0a))
* Support signature for all Interaction tool types ([b79108f](https://github.com/googleapis/js-genai/commit/b79108fdd60d11e45cac916e6ea369eac95ff570))
* Update data types from discovery doc. ([249b15a](https://github.com/googleapis/js-genai/commit/249b15a3b948d1453719af2a7df32490de20b423))

## [1.43.0](https://github.com/googleapis/js-genai/compare/v1.42.0...v1.43.0) (2026-02-26)


### Features

* Add gemini-3.1-pro-preview to list of models in Interactions ([14775fe](https://github.com/googleapis/js-genai/commit/14775fefb814c21d8f34b776935b72d7f20896bd))
* Add Image Grounding support to GoogleSearch tool ([9187ca7](https://github.com/googleapis/js-genai/commit/9187ca748b9de10037134e34e4da8ca06f0d2696))
* enable server side MCP and disable all other AFC when server side MCP is configured. ([c7888c4](https://github.com/googleapis/js-genai/commit/c7888c4aec34b7f86983ea0c55c499c1f8d089c2))
* Support more image sizes and resolutions ([54f4145](https://github.com/googleapis/js-genai/commit/54f41457984fc451e659ab594086bc462486e9d0))


### Bug Fixes

* change interactions media mime type to enum (breaking change for experimental feature) ([7c2d5b2](https://github.com/googleapis/js-genai/commit/7c2d5b29b8e7d2a146ec1a117ccef4fe13b4362e))

## [1.42.0](https://github.com/googleapis/js-genai/compare/v1.41.0...v1.42.0) (2026-02-18)


### Features

* Support multimodal embedding for Gemini Embedding 2.0 and support MaaS models in Models.embed_content() (Vertex AI API) ([944ae97](https://github.com/googleapis/js-genai/commit/944ae97f33168aa36612f4fec9717726b9d03629))

## [1.41.0](https://github.com/googleapis/js-genai/compare/v1.40.0...v1.41.0) (2026-02-10)


### Features

* Add HTTP retry support to the SDK ([37d4f2e](https://github.com/googleapis/js-genai/commit/37d4f2e806793d71074eb0b763336b5c7132224b))
* Add INCOMPLETE status to Interaction. ([519f837](https://github.com/googleapis/js-genai/commit/519f83706d86c18cac6f500a3273f0cd927bb63b))
* Pass retry options to the underlying Interactions client ([086cf82](https://github.com/googleapis/js-genai/commit/086cf82470dc7ba0393a3c63c060dc704b6d9586))
* Support encryption_spec in tuning job creation configuration for GenAI SDK ([e218add](https://github.com/googleapis/js-genai/commit/e218add2061ba7a387a7b9ecee0ca6e8b15c90f8))

## [1.40.0](https://github.com/googleapis/js-genai/compare/v1.39.0...v1.40.0) (2026-02-04)


### Features

* Update data types from discovery doc. ([bad81a7](https://github.com/googleapis/js-genai/commit/bad81a7c5f75404cc24610e33549cfdd90fd7594))

## [1.39.0](https://github.com/googleapis/js-genai/compare/v1.38.0...v1.39.0) (2026-01-30)


### Features

* Add `include_input` query parameter to Get Interaction endpoint. ([84bc7f4](https://github.com/googleapis/js-genai/commit/84bc7f4d386da05a5e893cfe810b078451400a30))
* Add registerFiles for you can use gcs files with mldev. ([7acf3e0](https://github.com/googleapis/js-genai/commit/7acf3e0e2bca83ce7be6b1a37a97f351343b9554))
* Support distillation tuning ([c9a2e72](https://github.com/googleapis/js-genai/commit/c9a2e72cf7d9a7a73a036ebddf0a10c509ee53e5))
* Support OSS Tuning in GenAI SDK ([258f211](https://github.com/googleapis/js-genai/commit/258f2115b0f2803caafe4c137d4a7d8dbd11d5dc))


### Bug Fixes

* Add metadata in batch inlined response ([0e95bb7](https://github.com/googleapis/js-genai/commit/0e95bb7a8dea285a5e7f2fad6457dc74ce9e8466))

## [1.38.0](https://github.com/googleapis/js-genai/compare/v1.37.0...v1.38.0) (2026-01-20)


### Features

* Add ModelArmorConfig support for prompt and response sanitization via the Model Armor service ([be65c24](https://github.com/googleapis/js-genai/commit/be65c2431d070bd19642623c97effccf4161f9a2))
* Allow custom endpoints for authentication with Vertex AI in Typescript ([891e32d](https://github.com/googleapis/js-genai/commit/891e32d4ac0ce23bc728e2fe1b38d0ef919ab639)), closes [#1137](https://github.com/googleapis/js-genai/issues/1137)
* Update data types from discovery doc. ([a16a180](https://github.com/googleapis/js-genai/commit/a16a18085a5647cde10243b788d6d2ce87fca009))
* Update data types from discovery doc. ([a4eaa8c](https://github.com/googleapis/js-genai/commit/a4eaa8c1455d94f660c5bf5145d57f0f54ec5581))

## [1.37.0](https://github.com/googleapis/js-genai/compare/v1.36.0...v1.37.0) (2026-01-15)


### Features

* Support 4:5 and 5:4 aspect ratio in Interactions ([5294da2](https://github.com/googleapis/js-genai/commit/5294da273cbc9a206cd58544b42d1de70500a7a9))

## [1.36.0](https://github.com/googleapis/js-genai/compare/v1.35.0...v1.36.0) (2026-01-14)


### Features

* Add FileSearchCallContent to Interactions ([ccf11a4](https://github.com/googleapis/js-genai/commit/ccf11a463f3364683b7c39ffec9670f77bcc16dc))
* Add ImageConfig to GenerationConfig for image generation in Interactions ([f34b6fb](https://github.com/googleapis/js-genai/commit/f34b6fbcb2ad846c73b9c47bfd3ba94e00eb73a9))
* Support JS local tokenizer ([bb429ad](https://github.com/googleapis/js-genai/commit/bb429ad3ed8d170f2a5abda01a00a918012ab80c))
* voice activity support ([3ad1011](https://github.com/googleapis/js-genai/commit/3ad101159a8257897940d6a1f94aa6b68b810f37))

## [1.35.0](https://github.com/googleapis/js-genai/compare/v1.34.0...v1.35.0) (2026-01-07)


### Features

* [Python] add RegisterFiles so gcs files can be used with genai. ([1bf555c](https://github.com/googleapis/js-genai/commit/1bf555c38e5001f147e29db16c1141653ec252d4))
* Add PersonGeneration to ImageConfig for Vertex Gempix ([b0753d7](https://github.com/googleapis/js-genai/commit/b0753d7a527ab1f5f7544576207036ef48ac75d1))

## [1.34.0](https://github.com/googleapis/js-genai/compare/v1.33.0...v1.34.0) (2025-12-16)


### Features

* Add minimal and medium thinking levels. ([19f8969](https://github.com/googleapis/js-genai/commit/19f8969f0cd9f423b10384d91a4ea8396a791d01))
* Add support for Struct in ToolResult Content. ([750a4f7](https://github.com/googleapis/js-genai/commit/750a4f79fea3198317a540563f04369302408a11))
* Add ultra high resolution to the media resolution in Parts. ([fa9a99e](https://github.com/googleapis/js-genai/commit/fa9a99e79d8c517011772a0edfe7c41c5d7518b7))
* Add ULTRA_HIGH MediaResolution and new ThinkingLevel enums ([b8a7d8c](https://github.com/googleapis/js-genai/commit/b8a7d8c98d29c9a121784796016b5d2674968799))
* Define and use DocumentMimeType for DocumentContent ([c2f118d](https://github.com/googleapis/js-genai/commit/c2f118df83b0a05a821f486c9126fe5967c1bf95))
* support multi speaker for Vertex AI ([94d681b](https://github.com/googleapis/js-genai/commit/94d681bba5f3280949fb852b4365f5f2bf8a82ee))

## [1.33.0](https://github.com/googleapis/js-genai/compare/v1.32.0...v1.33.0) (2025-12-11)


### Features

* Add IMAGE_RECITATION and IMAGE_OTHER enum values to FinishReason ([ab87f51](https://github.com/googleapis/js-genai/commit/ab87f51b8b2f0109d3ea89a18987c49101adfd70))
* Add voice activity detection signal. ([bff9695](https://github.com/googleapis/js-genai/commit/bff96959c8cec4ef710cb77551e944024884761f))
* Make the Interactions API public. ([a8dd67b](https://github.com/googleapis/js-genai/commit/a8dd67bc3267ed010c809fcd609d42811b042ebe))

## [1.32.0](https://github.com/googleapis/js-genai/compare/v1.31.0...v1.32.0) (2025-12-09)


### Features

* Add enableEnhancedCivicAnswers feature in GenerateContentConfig ([b429389](https://github.com/googleapis/js-genai/commit/b4293896f3ab718426c93c3507827955aeb51e37))
* Support ReplicatedVoiceConfig ([7a56e35](https://github.com/googleapis/js-genai/commit/7a56e35f7f4fb3beed903eb02817dd70c1a4b6a9))


### Bug Fixes

* Improve stream parsing performance ([c9c1359](https://github.com/googleapis/js-genai/commit/c9c13596365b495a66be3015c312936a38be6ebc))

## [1.31.0](https://github.com/googleapis/js-genai/compare/v1.30.0...v1.31.0) (2025-12-03)


### Features

* Add empty response for tunings.cancel() ([5dc25bc](https://github.com/googleapis/js-genai/commit/5dc25bcec56b0fdba1b893a332c915f2320ff0b8))

## [1.30.0](https://github.com/googleapis/js-genai/compare/v1.29.1...v1.30.0) (2025-11-18)


### Features

* add display name to FunctionResponseBlob ([81036ed](https://github.com/googleapis/js-genai/commit/81036edbea077b600d29c565c7dea5ad840d0fe0))
* add display name to FunctionResponseFileData ([564f718](https://github.com/googleapis/js-genai/commit/564f7180087ed35b69d5d0777a98a6992b7adb3e))
* Add generate_content_config.thinking_level ([4e586df](https://github.com/googleapis/js-genai/commit/4e586df51c403e12e5b715288e0fcd882b5aaf38))
* Add image output options to ImageConfig for Vertex ([fff5fb6](https://github.com/googleapis/js-genai/commit/fff5fb687be5630ec113c8c60114cbfc25156931))
* Add part.media_resolution ([4e586df](https://github.com/googleapis/js-genai/commit/4e586df51c403e12e5b715288e0fcd882b5aaf38))
* support Function call argument streaming for all languages ([b3b94f6](https://github.com/googleapis/js-genai/commit/b3b94f6e12e0895eac6b15ff54cc0ce3afd796e7))

## [1.29.1](https://github.com/googleapis/js-genai/compare/v1.29.0...v1.29.1) (2025-11-12)


### Bug Fixes

* Add missing fields to the model types ([8937903](https://github.com/googleapis/js-genai/commit/8937903299bf3180ec8eb806d189c642392f1546))
* Don't generate warnings from response.text property because of thought_signature. ([356b843](https://github.com/googleapis/js-genai/commit/356b84306542a972cc49ede11b24c8b0156d78eb))
* Fix base_steps parameter for recontext_image ([946415f](https://github.com/googleapis/js-genai/commit/946415ffc42bdc9bcf7f086aac9612ff7aaa89d2))

## [1.29.0](https://github.com/googleapis/js-genai/compare/v1.28.0...v1.29.0) (2025-11-05)


### Features

* add complete stats to BatchJob ([3263514](https://github.com/googleapis/js-genai/commit/3263514b69cfe4433401f6955a4bea9d739b16fc))
* Add FileSearch tool and associated FileSearchStore management APIs ([05cff8c](https://github.com/googleapis/js-genai/commit/05cff8ce01bb1579551f1f8d1fea95a6d2ae482a))
* Add FileSearch tool and associated FileSearchStore management APIs ([25aa2a4](https://github.com/googleapis/js-genai/commit/25aa2a40c4a3c859e9ac18335458260ed1210980))
* Add image_size to ImageConfig (Early Access Program) ([e1e883a](https://github.com/googleapis/js-genai/commit/e1e883aee308a1e5f166cd8981bc311a2057c616))
* Added phish filtering feature. ([4b75e5d](https://github.com/googleapis/js-genai/commit/4b75e5d142a11010ed21b967efb6cb74639c74c7))
* update the build configs ([97a2fac](https://github.com/googleapis/js-genai/commit/97a2faceea154754e95e29e2de9e5614056f406e))


### Bug Fixes

* disable AFC when there are AFC incompatible tool presented. ([30c63b4](https://github.com/googleapis/js-genai/commit/30c63b4b41e4fd75f18231a00774b9c13e9d423d))

## [1.28.0](https://github.com/googleapis/js-genai/compare/v1.27.0...v1.28.0) (2025-10-29)


### Features

* Add safety_filter_level and person_generation for Imagen upscaling ([aaceb1b](https://github.com/googleapis/js-genai/commit/aaceb1b78883db0ae08fb374c0f1ee4d960f1094))
* Add support for preference optimization tuning in the SDK. ([f74660e](https://github.com/googleapis/js-genai/commit/f74660e153964fea281f3d4b18f88460a5dac7b1))
* Pass file name to the backend when uploading with a file path ([7115726](https://github.com/googleapis/js-genai/commit/71157260ef1e92bffcd6e3250eb722b6931d7627))
* support default global location when not using api key with vertexai backend ([f8967b1](https://github.com/googleapis/js-genai/commit/f8967b1f353165b252e00407beebf2ca06831b76))
* Update `test-server-sdk` dependency to `^0.2.9`. ([8d507bf](https://github.com/googleapis/js-genai/commit/8d507bf42585dc0a6b1e1c47be61c024efd0a565))


### Bug Fixes

* Fix downloader. With this change after you await the download, the file write is complete, and the data is fully readable. ([127c9bf](https://github.com/googleapis/js-genai/commit/127c9bf29c0110a1292d5742c2bc87e4482eb6eb))

## [1.27.0](https://github.com/googleapis/js-genai/compare/v1.26.0...v1.27.0) (2025-10-23)


### Features

* Remove redundant calls to rollup/api-extractor, speeds up the TS SDK testing further by a factor of 2. ([009b75f](https://github.com/googleapis/js-genai/commit/009b75fd06129117cce480822efe9ffe9f13f853))


### Bug Fixes

* google auth ADC error ([f87611c](https://github.com/googleapis/js-genai/commit/f87611c70e0b1edcacd67f384fa14b4b2b37ac57))

## [1.26.0](https://github.com/googleapis/js-genai/compare/v1.25.0...v1.26.0) (2025-10-21)


### Features

* Add enable_enhanced_civic_answers in GenerationConfig ([0e95d72](https://github.com/googleapis/js-genai/commit/0e95d7244cccaeee3427a46d8843e9ba2fa38930))
* support jailbreak in HarmCategory and BlockedReason ([cd79a83](https://github.com/googleapis/js-genai/commit/cd79a83972a3c6a2e59e9b33004fb8e0e463eb9c))

## [1.25.0](https://github.com/googleapis/js-genai/compare/v1.24.0...v1.25.0) (2025-10-15)


### Features

* Support video extension for Veo on Gemini Developer API ([5d11d81](https://github.com/googleapis/js-genai/commit/5d11d810e2d8873be9197a3ae852f5b1df31e342))

## [1.24.0](https://github.com/googleapis/js-genai/compare/v1.23.0...v1.24.0) (2025-10-10)


### Features

* Enable Google Maps tool for Genai. ([b671fe9](https://github.com/googleapis/js-genai/commit/b671fe92f033b5ff47f2bd4c5353514e88b74b9b))
* Support enableWidget feature in GoogleMaps ([81ed6a3](https://github.com/googleapis/js-genai/commit/81ed6a3ba056493553794b0de0f276fb171e9a44))
* Support Gemini batch inline request's metadata and add test coverage to safety setting ([722562b](https://github.com/googleapis/js-genai/commit/722562b1c893f643d05d15c45ea1b81d2538f0ca))

## [1.23.0](https://github.com/googleapis/js-genai/compare/v1.22.0...v1.23.0) (2025-10-08)


### Features

* Add `NO_IMAGE` enum value to `FinishReason` ([5305334](https://github.com/googleapis/js-genai/commit/5305334d7c295b56bcfd0efe2bf8a1a7a5ba230a))
* Add labels field to Imagen configs ([1e9e96c](https://github.com/googleapis/js-genai/commit/1e9e96ca06520cde31a0506a7cf72bed635df45e))
* Add utility methods for creating `FunctionResponsePart` and creating FunctionResponse `Part` with `FunctionResponseParts` ([5a0ce38](https://github.com/googleapis/js-genai/commit/5a0ce383efbf09b3b9e4b14c720417879664c4a1))
* Enable Ingredients to Video and Advanced Controls for Veo on Gemini Developer API (Early Access Program) ([d5bd0c1](https://github.com/googleapis/js-genai/commit/d5bd0c1b8147711f604049069f433539544d4829))


### Bug Fixes

* support system_instruction and tools mapping via converter and cleanup handwritten mapping ([54ec204](https://github.com/googleapis/js-genai/commit/54ec204a1ff5f08ad619a78a5e13ad3708d50500))

## [1.22.0](https://github.com/googleapis/js-genai/compare/v1.21.0...v1.22.0) (2025-10-02)


### Features

* Add `ImageConfig` to `GenerateContentConfig` ([c137172](https://github.com/googleapis/js-genai/commit/c137172ddeb253341ce7aab5a1a84f172e63977a))
* Add thinking_config for live ([decc090](https://github.com/googleapis/js-genai/commit/decc090411c950c1fcc358ff0a04a2f67ae05100))
* rename ComputerUse tool (early access) ([e4345f9](https://github.com/googleapis/js-genai/commit/e4345f9175bcc729cd40d61905ad52ca6c3eba0d))

## [1.21.0](https://github.com/googleapis/js-genai/compare/v1.20.0...v1.21.0) (2025-09-25)


### Features

* Add FunctionResponsePart & ToolComputerUse.excludedPredefinedFunctions ([61620f6](https://github.com/googleapis/js-genai/commit/61620f64cc8ca6997e958bda6f61ed52faff71c8))
* Support Imagen 4 Ingredients on Vertex ([56cccfc](https://github.com/googleapis/js-genai/commit/56cccfca02b668ed3bfacc7e757eb821e827e35b))


### Bug Fixes

* [#963](https://github.com/googleapis/js-genai/issues/963) allow leading whitespace before data chunks ([24f4153](https://github.com/googleapis/js-genai/commit/24f4153ea652709e4093dd4f543c2fbebd693dc2))
* Expose `JOB_STATE_RUNNING` and `JOB_STATE_EXPIRED` for Gemini Batches states ([b513c69](https://github.com/googleapis/js-genai/commit/b513c69d2102b94733d2e436d8d1b8a47dd1bbf4))
* initialization of `pre_tuned_model_checkpoint_id` from tuning config. ([2e10e7f](https://github.com/googleapis/js-genai/commit/2e10e7f8d666fb8f0f332834266d9fd0a5d13c34))

## [1.20.0](https://github.com/googleapis/js-genai/compare/v1.19.0...v1.20.0) (2025-09-16)


### Features

* Add 'turn_complete_reason' and 'waiting_for_input' fields. ([cb54332](https://github.com/googleapis/js-genai/commit/cb543326e805cf1fc4f9167b1a8af797dc8a11ca))
* Add `VideoGenerationMaskMode` enum for Veo 2 Editing ([3e850fd](https://github.com/googleapis/js-genai/commit/3e850fdad8b5252608b8287b2e537fb9b0a2f35e))

## [1.19.0](https://github.com/googleapis/js-genai/compare/v1.18.0...v1.19.0) (2025-09-09)


### Features

* Add labels to create tuning job config ([220c4d6](https://github.com/googleapis/js-genai/commit/220c4d6c925d8ebfa3cfccff5ed964df1b775a62))
* Support Veo 2 Editing on Vertex ([6e34fd0](https://github.com/googleapis/js-genai/commit/6e34fd057cc88c300942f231f43e1c120f3a6fe6))


### Bug Fixes

* Enable `id` field in `FunctionCall` for Vertex AI. ([7c6e047](https://github.com/googleapis/js-genai/commit/7c6e047037103a0cc60c799a12dcc3ace3a5ba2f))

## [1.18.0](https://github.com/googleapis/js-genai/compare/v1.17.0...v1.18.0) (2025-09-09)


### Features

* generate the function_call class's converters ([e57a7bc](https://github.com/googleapis/js-genai/commit/e57a7bcc4e30e0f9ddef036bbe50680ebc476e83))
* Implement embed content batches. ([9cb8613](https://github.com/googleapis/js-genai/commit/9cb8613ef7646be0d6392f4da4da3eb6b0e6d5f6))

## [1.17.0](https://github.com/googleapis/js-genai/compare/v1.16.0...v1.17.0) (2025-09-02)


### Features

* Add resolution field for Gemini Developer API Veo 3 generation ([5ce467b](https://github.com/googleapis/js-genai/commit/5ce467b754b82f1a2ba18e75f27962c0764db091))

## [1.16.0](https://github.com/googleapis/js-genai/compare/v1.15.0...v1.16.0) (2025-08-27)


### Features

* add `sdkHttpResponse.headers` to *Delete responses. ([397c602](https://github.com/googleapis/js-genai/commit/397c6022864adfd5113da58977ee036d186e81a2))
* Add add_watermark field for recontext_image (Virtual Try-On, Product Recontext) ([e182fe8](https://github.com/googleapis/js-genai/commit/e182fe89deebf2c0bbe0310c689e444a56351896))
* Add output_gcs_uri to Imagen upscale_image ([8db102a](https://github.com/googleapis/js-genai/commit/8db102a976c6dadcf6596bdd2b378f982da1261b))
* add outputSchema support for MCP ([e2d4e50](https://github.com/googleapis/js-genai/commit/e2d4e507513009ba1bff79f193459772673ac42d))
* Add VALIDATED mode into FunctionCallingConfigMode ([af410e7](https://github.com/googleapis/js-genai/commit/af410e74f540411e809725f809caab40a624ba6f))
* Add VideoGenerationReferenceType enum for generate_videos ([eb17013](https://github.com/googleapis/js-genai/commit/eb170130c2c81b7f149f1d824b813fb3c44db36d))
* Support GenerateVideosSource for Veo GenerateVideos ([2241749](https://github.com/googleapis/js-genai/commit/2241749382f760eb942bf84318f64b2e9c535694))
* support tunings.cancel in the genai SDK for Python, Java, JS, and Go ([2d67d25](https://github.com/googleapis/js-genai/commit/2d67d25d4b7cbdeb6b04caf15cb6b8b3b1033e68))
* Update server test recordings to JSON. ([dd0a033](https://github.com/googleapis/js-genai/commit/dd0a0334375f373964acf9c7d6b4d2b8905226a1))


### Bug Fixes

* **js:** empty env vars should be treated as undefined. ([16a80c0](https://github.com/googleapis/js-genai/commit/16a80c04f0b8353a6c4e64a7d29c171e0c241ae3))

## [1.15.0](https://github.com/googleapis/js-genai/compare/v1.14.0...v1.15.0) (2025-08-18)


### Features

* Support Imagen image segmentation on Vertex ([6b86bae](https://github.com/googleapis/js-genai/commit/6b86baecc425197c2db1b734e93a4a5dcb9a10a4))
* Support Veo 2 Reference Images to Video Generation on Vertex ([6bca6ad](https://github.com/googleapis/js-genai/commit/6bca6ad37edd4ebda024b2eaf617d4ad213a791f))


### Bug Fixes

* **chats:** Drop the validation on part with empty text ([d2602d2](https://github.com/googleapis/js-genai/commit/d2602d2ec47402d567f095c6c621b258432ff896))
* Fix the bug to support Gemini Batch inlined requests system instruction ([843c774](https://github.com/googleapis/js-genai/commit/843c7746edc9497499b8af277f4f3901f31dce9a))

## [1.14.0](https://github.com/googleapis/js-genai/compare/v1.13.0...v1.14.0) (2025-08-13)


### Features

* add an _exclude_fields characteristic in the config for unused values to avoid unnecessary and unused code in converter and type generation. ([15a4504](https://github.com/googleapis/js-genai/commit/15a4504ac3455044bb3ef51440ccbf420168104e))
* enable continuous fine-tuning on a pre-tuned model in the SDK. ([027f09d](https://github.com/googleapis/js-genai/commit/027f09db662ce6b30f737b10b4d2efcb4282a9b6))
* support document name in grounding metadata ([b801236](https://github.com/googleapis/js-genai/commit/b8012365f7ec7917576ca048bbaa37ac9d011795))
* Support exclude_domains in Google Search and Enterprise Web Search ([8ed49f1](https://github.com/googleapis/js-genai/commit/8ed49f171e2a1bf2cfb187869e4682ed2f8bd2fb))


### Bug Fixes

* Replace `gemini-2.5-flash-preview-04-17` with `gemini-2.5-flash`. ([d7f1c30](https://github.com/googleapis/js-genai/commit/d7f1c304554c045cdd8bf710d11178a1d07b2983))

## [1.13.0](https://github.com/googleapis/js-genai/compare/v1.12.0...v1.13.0) (2025-08-06)


### Features

* Add image_size field for Gemini Developer API Imagen 4 generation ([9841ecb](https://github.com/googleapis/js-genai/commit/9841ecb359d57648e284271fdf3a477ca3c5d6f1))
* Add Lyria enum for music generation mode for vocalization ([b05821f](https://github.com/googleapis/js-genai/commit/b05821f5279ba0a579312fb66deafc79bf56fda5))
* allow methods in batch to return headers in sdk_http_response by default ([55a2be4](https://github.com/googleapis/js-genai/commit/55a2be418f132788e5be6266c05ba42bf96c4aa1))
* enable responseId for Gemini Developer API ([40e3a58](https://github.com/googleapis/js-genai/commit/40e3a58e31d09f77eb600c4e472965646ad7dd63))
* Support image recontext on Vertex ([e417867](https://github.com/googleapis/js-genai/commit/e417867f181ca3a577ed6089233d18110b5a6558))
* Support new enum types for UrlRetrievalStatus ([88b47e6](https://github.com/googleapis/js-genai/commit/88b47e6f4bebea188bf7baec437a948e16d703bb))

## [1.12.0](https://github.com/googleapis/js-genai/compare/v1.11.0...v1.12.0) (2025-07-30)


### Features

* allow methods in models to return headers in sdk_http_response by default. ([efdcb8a](https://github.com/googleapis/js-genai/commit/efdcb8a844155127cc58b05cfcb3f4f676613c1a))
* allow methods in tuning to return headers in sdk_http_response by default ([f81c16a](https://github.com/googleapis/js-genai/commit/f81c16a4723c0696e100c5926fe5416263621b8b))


### Bug Fixes

* Correctly populated the Rai filter reasons on Video Generation ([316cdb0](https://github.com/googleapis/js-genai/commit/316cdb05d0bf87a03e463812e48f7c0c8fe5296a))

## [1.11.0](https://github.com/googleapis/js-genai/compare/v1.10.0...v1.11.0) (2025-07-23)


### Features

* Add image_size field for Vertex Imagen 4 generation ([b6cc23e](https://github.com/googleapis/js-genai/commit/b6cc23ee90b576db1529f33ff5c209742baedab8))
* enable function calling for Callable Tool besides McpClient in generateContent. ([90565bd](https://github.com/googleapis/js-genai/commit/90565bda219f4a72bbbe72497c72c34f6ead83b5))
* Introduced Operations.get() which is a generic function to handle all Operation types. ([a6f85c1](https://github.com/googleapis/js-genai/commit/a6f85c1d5848f03b63b7038a0af6567caca295cf))
* return headers for list method in all modules. ([e8591a3](https://github.com/googleapis/js-genai/commit/e8591a3adf024e4667f55610d2069edb52be8f8d))
* Updates to codegen instructions to improve performance for TypeScript ([9c97ec6](https://github.com/googleapis/js-genai/commit/9c97ec645a7ab1e3a2e28319dac54a640e0eda57))

## [1.10.0](https://github.com/googleapis/js-genai/compare/v1.9.0...v1.10.0) (2025-07-17)


### Features

* Add `addWatermark` parameter to the edit image configuration. ([16bca99](https://github.com/googleapis/js-genai/commit/16bca999fe432eabd69c78988e2e6e4bc099342d))
* Adding codegen instructions to guide LLMs to generate code with the Google GenAI SDK ([7f74175](https://github.com/googleapis/js-genai/commit/7f741751ba7a7a15e29469c6debf25b6605252ed))
* Update `hasMcpToolUsage` to set the MCP tool usage when it is detected by calling `mcpToTool` ([a70f9c4](https://github.com/googleapis/js-genai/commit/a70f9c4d76d6b6d05f831fedeb1bc166f5226ef1))


### Bug Fixes

* **live:** enhance security by moving api key from query parameters to header ([f183b7d](https://github.com/googleapis/js-genai/commit/f183b7d7fa33f4f66bef4b7d49ab0c4848cca2e4))
* **live:** Rollback commit f183b7d, breaks live in web env ([be24e86](https://github.com/googleapis/js-genai/commit/be24e86e572c35d5b39313a9b154a04f7717340f))

## [1.9.0](https://github.com/googleapis/js-genai/compare/v1.8.0...v1.9.0) (2025-07-09)


### Features

* Add new languages for Imagen 4 prompt language ([65be769](https://github.com/googleapis/js-genai/commit/65be7692d02e83708348980b7c771f673d744f84))


### Bug Fixes

* add unref() for request timeouts ([6b76c4b](https://github.com/googleapis/js-genai/commit/6b76c4b5850b28f246d11ff99bb556e9e3318ee6))

## [1.8.0](https://github.com/googleapis/js-genai/compare/v1.7.0...v1.8.0) (2025-07-01)


### Features

* Enable Vertex Multimodal Dataset as input to supervised fine-tuning. ([055b435](https://github.com/googleapis/js-genai/commit/055b435ab57f6beb46fc0d0da757b4a24ff05e2d))
* Support Batches delete ([6cd9174](https://github.com/googleapis/js-genai/commit/6cd917424ea783023f6b4197bb35554481539dba))
* Support different media input in Vertex Live API ([305952e](https://github.com/googleapis/js-genai/commit/305952e3bd62729248e80a57bbaac0a9254a14ee))

## [1.7.0](https://github.com/googleapis/js-genai/compare/v1.6.0...v1.7.0) (2025-06-25)


### Features

* Add compressionQuality enum for generate_videos ([4325773](https://github.com/googleapis/js-genai/commit/432577312dedb474e6892963f83edba830d9ed6d))
* Add enhance_input_image and image_preservation_factor fields for upscale_image ([13eedda](https://github.com/googleapis/js-genai/commit/13eedda4c7ba0b190481e5e7f43995542702ee25))
* Batches support in TS ([dd7355e](https://github.com/googleapis/js-genai/commit/dd7355efdfec4a7323c204b8bad6e6b07d897557))
* expose the responseJsonSchema in GenerateContentConfig ([db54a5f](https://github.com/googleapis/js-genai/commit/db54a5f0f3cfa1f4ec300c2ea115eaf239a01639))


### Bug Fixes

* **live:** support ArrayBuffer in WebSocket messages ([5a8aeac](https://github.com/googleapis/js-genai/commit/5a8aeac1ce69e098b12f50b1299dab19ef0bd23a)), closes [#714](https://github.com/googleapis/js-genai/issues/714)

## [1.6.0](https://github.com/googleapis/js-genai/compare/v1.5.1...v1.6.0) (2025-06-21)


### Features

* allow users to access headers for generateContent method and generateContentStream ([f5f0e02](https://github.com/googleapis/js-genai/commit/f5f0e023805ca75be348b38ad6a9382d5707f97a))
* enable json schema for controlled output and function declaration. ([7d53d57](https://github.com/googleapis/js-genai/commit/7d53d578ea8b6fa7a418312357a8a593d3c0122a))
* Include status code and export HTTP errors ([bcabcb6](https://github.com/googleapis/js-genai/commit/bcabcb6fa2975ff8b0afbbf108748def39f1e9aa))
* support extra_body in HttpOptions ([1d48b6e](https://github.com/googleapis/js-genai/commit/1d48b6eafaee0d39ea72f7bfc396e45ada6c69ae))


### Bug Fixes

* Fix build errors when the mcp package is not installed. ([5b7e695](https://github.com/googleapis/js-genai/commit/5b7e695552b6d5cd1e55056bbe6bc9349a479e18))

## [1.5.1](https://github.com/googleapis/js-genai/compare/v1.5.0...v1.5.1) (2025-06-13)


### Bug Fixes

* Update MCP dependencies to be type-only ([648019b](https://github.com/googleapis/js-genai/commit/648019bebb5cff3e8b3bb6db72534934bd7c1357))

## [1.5.0](https://github.com/googleapis/js-genai/compare/v1.4.0...v1.5.0) (2025-06-11)


### Features

* add a timeout parameter to CallableToolConfig ([06f31fd](https://github.com/googleapis/js-genai/commit/06f31fdbb8be612759385190c6a03ea03d103dcf))
* Add datastore_spec field for VertexAISearch ([1b18a52](https://github.com/googleapis/js-genai/commit/1b18a527ab4b9526a8901ecdc0453795df0905bf))
* Add support for Veo frame interpolation and video extension ([53f22e6](https://github.com/googleapis/js-genai/commit/53f22e6ce54dc0b226145e9bcba20b731ea4645f))
* Make the MCP SDK an optional peer dependency. ([2472fd3](https://github.com/googleapis/js-genai/commit/2472fd364a29ad3cf3e15bbb61a1f3ac00914d86))
* RAG - Introducing context storing for Gemini Live API. ([bdc2355](https://github.com/googleapis/js-genai/commit/bdc2355f2f10b839aa95162216dc4d35c60cd58e))


### Bug Fixes

* Prioritize credentials over implicit api key (from env) for node client using Vertex AI ([d82aba2](https://github.com/googleapis/js-genai/commit/d82aba244bdb804b063ef8a983b2916c00b901d2)), closes [#616](https://github.com/googleapis/js-genai/issues/616)

## [1.4.0](https://github.com/googleapis/js-genai/compare/v1.3.0...v1.4.0) (2025-06-04)


### Features

* Add enhance_prompt field for Gemini Developer API generate_videos ([ea3cc8e](https://github.com/googleapis/js-genai/commit/ea3cc8e8eae1df3dd1cc7fe0a897a12705c51a59))
* Enable url_context for Vertex ([e377f58](https://github.com/googleapis/js-genai/commit/e377f583747d1546fbc9ea1412c9c51bdf11c977))
* **js:** Support `GEMINI_API_KEY` as environment variable for setting API key. ([97850ad](https://github.com/googleapis/js-genai/commit/97850ada42304ef6877523a9c3006303abcfea2a))


### Bug Fixes

* defined Type becomes TYPE_UNSPECIFIED when obfuscation is enabled ([1ddf4f5](https://github.com/googleapis/js-genai/commit/1ddf4f5e19b774588d5d51fcc854c9cdad31bd61))
* Update live SDK sample to address choppy audio quality ([319bcbb](https://github.com/googleapis/js-genai/commit/319bcbbec8164b84c1f5a052435dcf62713572d5))
* use Enum's value instead of keys for obfuscation. ([132bd04](https://github.com/googleapis/js-genai/commit/132bd04913ccacbd317cd7273c318059b57e42fb))

## [1.3.0](https://github.com/googleapis/js-genai/compare/v1.2.0...v1.3.0) (2025-05-30)


### Features

* Adding `thought_signature` field to the `Part` to store the signature for thoughts. ([20815b2](https://github.com/googleapis/js-genai/commit/20815b269a0154c52787d9b26e053a089154ca3c))
* include UNEXPECTED_TOOL_CALL enum value to FinishReason for Vertex AI APIs. ([bd5a2bf](https://github.com/googleapis/js-genai/commit/bd5a2bf87d6d927b0286ff80871a8a2a85a09c0c))
* Support ephemeral auth tokens as API keys for live connections in TS. ([507bfb5](https://github.com/googleapis/js-genai/commit/507bfb5a4a1d8cb3fbcb67c28d8b3dfcb5c35dcb))
* Support ephemeral token creation in TS ([425cfe6](https://github.com/googleapis/js-genai/commit/425cfe62eea596fd6ac2463aef664d5163258c4e))


### Bug Fixes

* Rename LiveEphemeralParameters to LiveConnectConstraints. ([86e9652](https://github.com/googleapis/js-genai/commit/86e96524049e5576e240cf9cf22bd8af340e2e18))

## [1.2.0](https://github.com/googleapis/js-genai/compare/v1.1.0...v1.2.0) (2025-05-28)


### ⚠ BREAKING CHANGES TO EXPERIMENTAL FEATURES

* Remove unsupported Lyria enum for music generation mode

### Features

* Add generate_audio field for private testing of video generation ([37e14c5](https://github.com/googleapis/js-genai/commit/37e14c5bb29a26733601548acf109f8c0b25bbfb))


### Documentation

* fix README typo ([04259ad](https://github.com/googleapis/js-genai/commit/04259ad8ebb07663bd3935ee8142ffda3c9b1dff))


### Miscellaneous Chores

* Remove unsupported Lyria enum for music generation mode ([0b935cd](https://github.com/googleapis/js-genai/commit/0b935cdbe3ac10a1741619d946e865f352ba3333))

## [1.1.0](https://github.com/googleapis/js-genai/compare/v1.0.1...v1.1.0) (2025-05-26)


### Features

* Add CommonJS modules ([f40c47c](https://github.com/googleapis/js-genai/commit/f40c47c8b2fd275bd8536f889bef21f2ec1faf05))
* support new fields in FileData, GenerationConfig, GroundingChunkRetrievedContext, RetrievalConfig, Schema, TuningJob, VertexAISearch, ([cd04548](https://github.com/googleapis/js-genai/commit/cd0454862b4a0251d2606eeca8500b3b76004944))

## [1.0.1](https://github.com/googleapis/js-genai/compare/v1.0.0...v1.0.1) (2025-05-22)

> [!NOTE]
> This version drops support for end-of-life Node.js v18.

### Bug Fixes

* After an error on sendMessage, all subsequent calls fail with the same error ([778abcc](https://github.com/googleapis/js-genai/commit/778abccceffb5148762ed35d53c7e957d3284aee))
* Fixed sendMessage subsequent calls test to follow the arrange-act-assert pattern ([778abcc](https://github.com/googleapis/js-genai/commit/778abccceffb5148762ed35d53c7e957d3284aee))
* Unbreak direct `require`s from node. ([023efd5](https://github.com/googleapis/js-genai/commit/023efd5a4c225451a494dcf6c7785bbdc40b83ea))

## [1.0.0](https://github.com/googleapis/js-genai/compare/v0.15.0...v1.0.0) (2025-05-19)


### ⚠ BREAKING CHANGES

* Fix Lyria method name for JS, update parameters type

### Features

* Support ephemeral token creation in Python ([8e12730](https://github.com/googleapis/js-genai/commit/8e127309f071d243779acf6cc32b2e7e0d388679))
* Support using ephemeral token in Live session connection in Python ([8e12730](https://github.com/googleapis/js-genai/commit/8e127309f071d243779acf6cc32b2e7e0d388679))


### Bug Fixes

* allow McpClient to be passed in with AFC disabled. ([b13f1f8](https://github.com/googleapis/js-genai/commit/b13f1f8d0a4a81140486a63e9e02ff2f7fcca17e))
* Blob handling in realtime music ([f760755](https://github.com/googleapis/js-genai/commit/f760755c88e3915e61666408419136816d99acd5))
* Prevent MCP label from being appended multiple times if they already exist ([c59ffe7](https://github.com/googleapis/js-genai/commit/c59ffe7cc04594d50557a697ad45b72d7cadc35b))


### Documentation

* No longer preview. ([5e137d4](https://github.com/googleapis/js-genai/commit/5e137d487a4230da40ee1218e5b8b9c2ac68e6bd))


### Miscellaneous Chores

* Fix Lyria method name for JS, update parameters type ([99dba6e](https://github.com/googleapis/js-genai/commit/99dba6e695ac7266d1bd469813466f22ec4174f6))

## [0.15.0](https://github.com/googleapis/js-genai/compare/v0.14.1...v0.15.0) (2025-05-19)


### Features

* add `time range filter` to Google Search Tool ([a938111](https://github.com/googleapis/js-genai/commit/a93811117f7346eb860c8848aef4f309a1b1ddf5))
* Add basic support for async function calling. ([8e2f357](https://github.com/googleapis/js-genai/commit/8e2f3573f97ceb0468a2327751e76892c2979430))
* Add CallableToolConfig to specify behavior for FunctionDeclarations ([c4148d0](https://github.com/googleapis/js-genai/commit/c4148d0c711d17840cf9e6b2397dbbb8d8aeb7c1))
* add configurations for afc. ([ce7855b](https://github.com/googleapis/js-genai/commit/ce7855b96abdc098e52b388c6cc048a0c001f3ba))
* add live proactivity_audio and enable_affective_dialog ([20e3892](https://github.com/googleapis/js-genai/commit/20e3892d8a4e1216cbdab626e6066941f654ff9f))
* Add Lyria Realtime music generation support for JS ([aefcaa5](https://github.com/googleapis/js-genai/commit/aefcaa56c3198928892674f691ddbfa64d169197))
* Add Lyria Realtime Music Types ([99255d8](https://github.com/googleapis/js-genai/commit/99255d8bdb01ca165c19086fbd6094c426c2050b))
* Add MCP telemetry usage to TS SDK. ([09a83e9](https://github.com/googleapis/js-genai/commit/09a83e93f7289e9466aa0aca55369a1ea4576ffe))
* add multi-speaker voice config ([6fe6074](https://github.com/googleapis/js-genai/commit/6fe60740f0e2c918d521edc9c3d82a965451c6ff))
* Add support for lat/long in search. ([4cd79f6](https://github.com/googleapis/js-genai/commit/4cd79f6f68c75c8fcc3d28f3cc3a013b4818cf9e))
* Add support for MCP in TS SDK. ([921a4be](https://github.com/googleapis/js-genai/commit/921a4be90ccc3cf5fb330050acfdef0ac8d415fb))
* add support for propertyOrdering field. ([a77822b](https://github.com/googleapis/js-genai/commit/a77822bf8af27a8070c2a376b1561ec851a4b9a9))
* Add Video FPS, and enable start/end_offset for MLDev ([19f20e9](https://github.com/googleapis/js-genai/commit/19f20e9f4eec6e5c0e8c89fd339486ccdd8a363c))
* Enable AFC on Generate content stream ([ff2ce35](https://github.com/googleapis/js-genai/commit/ff2ce35746964dc8b32d97908c533618b962348f))
* export the createJsonSchemaValidator methods to be available for other library. ([b3359a1](https://github.com/googleapis/js-genai/commit/b3359a17cf5db85d19131748731e0d843c473035))
* List all mcp tools to max and mcpToTool taking a spread. ([44cd9c9](https://github.com/googleapis/js-genai/commit/44cd9c9fb1f78eee9351b1bac1ba5ba51ba08515))
* **MCP:** Add a new interface for automatic function calling ([dc49ffc](https://github.com/googleapis/js-genai/commit/dc49ffc0f248da55d11e14a2e5e71988968afe87))
* **MCP:** Add mcpToTool to pass MCP clients for automatic function calling ([825f385](https://github.com/googleapis/js-genai/commit/825f3858994af377f54c870df40f1a4e37d68a73))
* Remove MCP Tool and MCP Client from ToolUnion ([d35e16d](https://github.com/googleapis/js-genai/commit/d35e16d1ac0c4491648f33838028a21386e76993))
* support customer-managed encryption key in cached content ([3e7437a](https://github.com/googleapis/js-genai/commit/3e7437a70210f4075e904ce45f026bcf49d42297))
* Support Url Context Retrieval tool ([aaaf9a9](https://github.com/googleapis/js-genai/commit/aaaf9a9e6e694341edd972f67e33ded13bcb4e0c))


### Bug Fixes

* Add an ES module for node environments. ([ff4bbd1](https://github.com/googleapis/js-genai/commit/ff4bbd11f5f1b6cfe2082862625a2a7f4d062c8e))
* Add default headers to model calls when MCP is enabled ([9442eea](https://github.com/googleapis/js-genai/commit/9442eea9d1445b2f2a33ebbc1a65c64a011b8fd1))
* Allow contents with no-text thoughts in chat history ([4112d1c](https://github.com/googleapis/js-genai/commit/4112d1c9379d5f111c1226878ded702aaa3b8ab8))
* **chats:** Enforce internal management of chat history ([abe592f](https://github.com/googleapis/js-genai/commit/abe592f106fb33c79d1b3e5fcbcddb4d6572d853))
* **chats:** Relax the constraint on chat turns ([68115a8](https://github.com/googleapis/js-genai/commit/68115a8c2ff5fba5c8fd79cace52a4f1abca130f))
* make the system-test build. ([dd7154c](https://github.com/googleapis/js-genai/commit/dd7154ccde87e93753fbf61ec8aef132901c3bb0))
* move test-server-sdk from dependencies to devDependencies ([233a909](https://github.com/googleapis/js-genai/commit/233a909cc8537ece29a54440731c59601dc721d0))
* Move test-server-sdk to devDependencies ([#574](https://github.com/googleapis/js-genai/issues/574)) ([b64deeb](https://github.com/googleapis/js-genai/commit/b64deeb3a4e241fbf80e10b981c6ecc52e278863))
* Run tests against Node 24 ([28a56ac](https://github.com/googleapis/js-genai/commit/28a56ac2e592d1647c46e391e9207ab919c27f0b))
* Skip MCP tool call when function name not present in the tool ([9f3d360](https://github.com/googleapis/js-genai/commit/9f3d360a1d8dfdc740c0cabebfc74e6705183060))

## [0.14.1](https://github.com/googleapis/js-genai/compare/v0.14.0...v0.14.1) (2025-05-15)


### Bug Fixes

* Move test-server-sdk to devDependencies ([#574](https://github.com/googleapis/js-genai/issues/574)) ([5913e59](https://github.com/googleapis/js-genai/commit/5913e59c26f362147eafb1b883604b8be3641e09))

## [0.14.0](https://github.com/googleapis/js-genai/compare/v0.13.0...v0.14.0) (2025-05-13)


### Features

* Add Imagen edit_image support in JS SDK ([6c99936](https://github.com/googleapis/js-genai/commit/6c999365c457ceed083862f6b572f551f3e1dc63))
* Add Imagen upscale_image support for JS ([6fe1a68](https://github.com/googleapis/js-genai/commit/6fe1a687c4ff23b1df802b4fe88b1d24dabf3068))
* add support for audio, video, text and session resumption in java. ([e5542c6](https://github.com/googleapis/js-genai/commit/e5542c695d36059e7602b3f6c3ee398c33cfc4d9))
* support display_name for Blob class when calling Vertex AI ([fc35f51](https://github.com/googleapis/js-genai/commit/fc35f5178b576bdf6c134d7313fc6fd5e6c6ea93))
* Support tuning checkpoints ([6bd9c9e](https://github.com/googleapis/js-genai/commit/6bd9c9e9a1b3d0b69b05ae78d226842dd94ff110))

## [0.13.0](https://github.com/googleapis/js-genai/compare/v0.12.0...v0.13.0) (2025-05-07)


### Features

* Add `text` and `data` accessors to LiveServerMessage ([a3c4201](https://github.com/googleapis/js-genai/commit/a3c42011e8681d14e97f1b2b071789a814099c43))
* Add `Tool.enterprise_web_search` field ([29b097d](https://github.com/googleapis/js-genai/commit/29b097d5cc864c66f7259fadb6c4fe3c03246192))
* Add a models.list function to list available models. ([477d9ec](https://github.com/googleapis/js-genai/commit/477d9ecacfab28d30c8422e0eb38e27974422460))
* Add Files.download method. ([8f44c99](https://github.com/googleapis/js-genai/commit/8f44c99bf5e2503474d77688f13b3d746d236795))
* Add support for Grounding with Google Maps ([41f0cc2](https://github.com/googleapis/js-genai/commit/41f0cc29c949e05872051b5caef07d50caad86d4))
* enable input transcription for Gemini API. ([767c5d5](https://github.com/googleapis/js-genai/commit/767c5d5696dd8ef30e65d409c0716b9b5bb42b1a))
* Support global location (fixes [#502](https://github.com/googleapis/js-genai/issues/502)) ([ff906fb](https://github.com/googleapis/js-genai/commit/ff906fbc4c87b8fe8a842b5450e9b52f8025105d))


### Bug Fixes

* add retry logic for missing X-Goog-Upload-Status header for js ([8cf039e](https://github.com/googleapis/js-genai/commit/8cf039eef0e0bc031129e523f5032802ca8694dd))

## [0.12.0](https://github.com/googleapis/js-genai/compare/v0.11.0...v0.12.0) (2025-04-30)


### Features

* add support for live grounding metadata ([f5ed429](https://github.com/googleapis/js-genai/commit/f5ed429add42b71a90a9c986ca7c818759866085))

## [0.11.0](https://github.com/googleapis/js-genai/compare/v0.10.0...v0.11.0) (2025-04-30)


### Features

* add models.delete and models.update to manage tuned models ([0766718](https://github.com/googleapis/js-genai/commit/076671891bca70cbd33f01b18d2dbfc1d60c4c13))
* Added support for Tuning operations ([d5a035f](https://github.com/googleapis/js-genai/commit/d5a035f9f5d682484821737c2b3fb5fda3b41256))
* make min_property, max_property, min_length, max_length, example, patter fields available for Schema class when calling Gemini API ([5f91ee7](https://github.com/googleapis/js-genai/commit/5f91ee780e0af3022b847043f07ed06455609300))


### Bug Fixes

* Apply converters to list items when the API value isn't an array ([249769f](https://github.com/googleapis/js-genai/commit/249769ff17989aa3d3f037f342fc12c26194421c))
* **chats:** Properly handle streaming errors to not throw an error that couldn't be caught, which might result in crash in web. Fixes [#487](https://github.com/googleapis/js-genai/issues/487) ([0b62e15](https://github.com/googleapis/js-genai/commit/0b62e15b0a0c1dff06c55b51df922bceb39bf58a))
* **CI:** Fix docs generation for release event ([899969e](https://github.com/googleapis/js-genai/commit/899969e4acef0261d58351547c3292de67d3aee1))
* Clean the CHANGELOG to remove the changes not included in the bundle. ([89b1d66](https://github.com/googleapis/js-genai/commit/89b1d668213a8f95d39ab55a1619aa4a89508605))
* do not raise error for `default` field in Schema for Gemini API calls ([6f72396](https://github.com/googleapis/js-genai/commit/6f7239655caab724320b75ce29d733a9a4a9b667))
* Don't transform lists twice ([249769f](https://github.com/googleapis/js-genai/commit/249769ff17989aa3d3f037f342fc12c26194421c))

## [0.10.0](https://github.com/googleapis/js-genai/compare/v0.9.0...v0.10.0) (2025-04-23)


### Features

* add additional realtime input fields ([2150416](https://github.com/googleapis/js-genai/commit/2150416bb255418ff22c77006b4f8fa907b1c69c))
* Add helper function `GenerateContentResponse.data` to return concatenation of all inline data parts. ([97b59a2](https://github.com/googleapis/js-genai/commit/97b59a29c0170ff7eabbecc8f6e335fd92d19aaa))
* Allow users to set AbortSignal inside per request config to cancel http request ([c44f48d](https://github.com/googleapis/js-genai/commit/c44f48d91a60c564abb904f0d3c1fe70f8d833c9))
* support `default` field in Schema when users call Gemini API ([2e61cce](https://github.com/googleapis/js-genai/commit/2e61cce3d45b1ab94d6b488286d918bbf7b3f41f))
* Support setting the default base URL in clients via setDefaultBaseUrls() ([df978b8](https://github.com/googleapis/js-genai/commit/df978b8c42fd5c634d9ad4ba8c42bc301807d492))
* Use ws:// for websockets established over http base URLs. ([774505b](https://github.com/googleapis/js-genai/commit/774505bd14a5b438464c4ab9a17da81b7c971d7c))


### Bug Fixes

* Return actual error text from streaming response ([808e0b5](https://github.com/googleapis/js-genai/commit/808e0b5e14023f1484eb01d3bc02d0e76e584d92)), closes [#346](https://github.com/googleapis/js-genai/issues/346)
* Update _api_client to parse and throw errors during processing stream responses (fixes [#461](https://github.com/googleapis/js-genai/issues/461)) ([1932f1d](https://github.com/googleapis/js-genai/commit/1932f1dd7d5012747918cb6f8f0dcbd9b4581838))

## [0.9.0](https://github.com/googleapis/js-genai/compare/v0.8.0...v0.9.0) (2025-04-17)


### ⚠ BREAKING CHANGES

* Simplified the types allowed on the generateContent contents parameter.

### Features

* add a helper module to process zod objecsts. ([fad2789](https://github.com/googleapis/js-genai/commit/fad278993bdb34202cf8d6ddc390d6abc467d62a))
* add support for model_selection_config to GenerateContentConfig ([37a9cae](https://github.com/googleapis/js-genai/commit/37a9cae47597d65c820e618d365af56255b56099))
* Expose transcription configurations for audio in TS, and move generationConfig to the top level LiveConnectConfig ([d3a841d](https://github.com/googleapis/js-genai/commit/d3a841d2db1845fc9ed278a30d509dc5c6e699a8))
* Simplified the types allowed on the generateContent contents parameter. ([324d158](https://github.com/googleapis/js-genai/commit/324d1588aa87ff07a76db79f4b71dcbabe63bb38))
* Support audio transcription in Vertex Live API ([8d11c04](https://github.com/googleapis/js-genai/commit/8d11c045dd17a141dfb6561030be05e3ccde92b0))
* Support RealtimeInputConfig, and language_code in SpeechConfig in python ([004ff6a](https://github.com/googleapis/js-genai/commit/004ff6a2f44072c96969ace22cffbf7679ad684b))
* Update VertexRagStore ([043d06c](https://github.com/googleapis/js-genai/commit/043d06cc4ca0db1593f7a28aaae9f012c0a60763))


### Bug Fixes

* **CI:** Fix stable docs generation with release event ([89c61b9](https://github.com/googleapis/js-genai/commit/89c61b904baf44f7c3738acf7e13177ac22cd387))

## [0.8.0](https://github.com/googleapis/js-genai/compare/v0.7.0...v0.8.0) (2025-04-09)


### Features

* Add domain to Web GroundingChunk ([dc56670](https://github.com/googleapis/js-genai/commit/dc56670247463694903e039e6a241a18c1fbc2cb))
* Add generationComplete notification to LiveServerContent ([4d9811b](https://github.com/googleapis/js-genai/commit/4d9811b452455d5e3462de4a21964a037c9e42bf))
* add session resumption to live module ([b5c6975](https://github.com/googleapis/js-genai/commit/b5c69758819c0313cdd883d07dc5e18891d46cd2))
* add session resumption. ([fff2b66](https://github.com/googleapis/js-genai/commit/fff2b66470fabcca4959aa4cfc80e350d776b91d))
* Add thinking_budget to ThinkingConfig for Gemini Thinking Models ([76e0e18](https://github.com/googleapis/js-genai/commit/76e0e183dea9dee7dd3ea14ed3dff3970d94a3c5))
* Add traffic type to GenerateContentResponseUsageMetadata ([d84156e](https://github.com/googleapis/js-genai/commit/d84156e0e0dfa40cdf0e0ebe3d9530acbf26251d))
* Add types for configurable speech detection ([fc861bc](https://github.com/googleapis/js-genai/commit/fc861bc2c01b9c391fdcf7a3aa1abff3a9ec809b))
* Add types to support continuous sessions with a sliding window ([0fd8256](https://github.com/googleapis/js-genai/commit/0fd825664b203e9594e2a5ea8524c8aefc5f7733))
* Add UsageMetadata to LiveServerMessage ([67b34f7](https://github.com/googleapis/js-genai/commit/67b34f70dd4433883feabf4a8d6a44a3dcb9b629))
* expose generation_complete, input/output_transcription & input/output_audio_transcription to SDK for Vertex Live API ([1e8be50](https://github.com/googleapis/js-genai/commit/1e8be506f635b910d421ef9b4d6f1785a4c94935))
* merge GenerationConfig into LiveConnectConfig ([d25d77d](https://github.com/googleapis/js-genai/commit/d25d77d442ab7e2408c59d0e0c88f02eeaa31d2f))
* Populate X-Server-Timeout header when a request timeout is set. ([6f00495](https://github.com/googleapis/js-genai/commit/6f0049540998f6344819177ccabccf9961d3b200))
* support media resolution ([9ebd58b](https://github.com/googleapis/js-genai/commit/9ebd58b8552a55e30f9f01a1ca34b5c3b8c2a44d))
* Support models.get() for getting model information ([fc62381](https://github.com/googleapis/js-genai/commit/fc62381883db7b837640038d320adb563cbb83e3))
* Update Live converters to pass along configurable speech detection parameters ([8301fa2](https://github.com/googleapis/js-genai/commit/8301fa2bd8e4d1312212ac3b47286ca69ef5cdf2))
* Update Live converters to pass along params to support continuous sessions with a sliding window ([3814d92](https://github.com/googleapis/js-genai/commit/3814d929a8a8a0eb37ccc71f575d49b90bda8e02))


### Bug Fixes

* Use authentication headers as provided by google-auth-library ([94b11a1](https://github.com/googleapis/js-genai/commit/94b11a1b6e62c60bb03b3d49c150bccf0b1d97c7))

## [0.7.0](https://github.com/googleapis/js-genai/compare/v0.6.1...v0.7.0) (2025-03-27)


### ⚠ BREAKING CHANGES

* Change File.sizeBytes from number type to string type

### Features

* Add experimental generate_video support ([0fa1f05](https://github.com/googleapis/js-genai/commit/0fa1f053e3904f72218ad19b44e42acf180e8364))
* add MediaModalities for ModalityTokenCount ([9869098](https://github.com/googleapis/js-genai/commit/98690986bccb7e13707cd283a71c7ce6e1ccccb0))


### Bug Fixes

* Change File.sizeBytes from number type to string type ([184c7db](https://github.com/googleapis/js-genai/commit/184c7db957e7abb0e572660272f717f1b40abac1))
* Update tLiveClienttToolResponse() to accept FunctionResponse[] ([4cab8bf](https://github.com/googleapis/js-genai/commit/4cab8bfe19dab6ac6708e9d3f6e5ab6bba6969f1))

## [0.6.1](https://github.com/googleapis/js-genai/compare/v0.6.0...v0.6.1) (2025-03-25)


### Features

* Add engine to VertexAISearch ([69dfbaf](https://github.com/googleapis/js-genai/commit/69dfbaf95c6e0c98d962ef7172aa41a455ecbdc1))
* allow title property to be sent to Gemini API. Gemini API now supports the title property, so it's ok to pass this onto both Vertex and Gemini API. ([c5855a3](https://github.com/googleapis/js-genai/commit/c5855a310b02fcf2d12ec5d23a7f7fac943aa22f))
* implement files.delete for JS client SDK. ([4ac44de](https://github.com/googleapis/js-genai/commit/4ac44de9b1cb5d71274b24287149b39a3b934257))
* Save prompt safety attributes in dedicated field for generate_images ([1a774fa](https://github.com/googleapis/js-genai/commit/1a774fa18db4ca26bc97e1947f308837b16620ae))


### Bug Fixes

* schema transformer logic fix. ([6311f60](https://github.com/googleapis/js-genai/commit/6311f60539a12f6a0287c746c1367904af274197))

## [0.6.0](https://github.com/googleapis/js-genai/compare/v0.5.0...v0.6.0) (2025-03-20)


### ⚠ BREAKING CHANGES

* Unexport Content converter functions

### Features

* add IMAGE_SAFTY enum value to FinishReason ([81ae907](https://github.com/googleapis/js-genai/commit/81ae907a997d6f2e0a98d6b06906fdcfc0bb3770))


### Code Refactoring

* Separate converter functions to dedicated _{module}_converters.ts file for readability ([bb9ba98](https://github.com/googleapis/js-genai/commit/bb9ba987ffb1cd55647c0a2adaee9b7096b0b974))

## [0.5.0](https://github.com/googleapis/js-genai/compare/v0.4.0...v0.5.0) (2025-03-20)


### ⚠ BREAKING CHANGES

* Make "turnComplete:true" the default.

### Features

* Add sendClientContent, sendRealtimeInput, sendToolResponse to live session ([e7ec3c0](https://github.com/googleapis/js-genai/commit/e7ec3c087f628faea7c689e36a46a17e9530ead2))
* Make "turnComplete:true" the default. ([5f77e3e](https://github.com/googleapis/js-genai/commit/5f77e3e05c8ab95907082921eb99728b46503766))
* Support Google Cloud Express for Vertex AI ([e15c7f3](https://github.com/googleapis/js-genai/commit/e15c7f3675cbf703341ed3a39a75c038f07eb687))
* support new UsageMetadata fields ([fe000ed](https://github.com/googleapis/js-genai/commit/fe000ed1c8b74fd274d0bfae1271c317c232cb28))
* Support Vertex AI on browser runtimes ([e15c7f3](https://github.com/googleapis/js-genai/commit/e15c7f3675cbf703341ed3a39a75c038f07eb687))
* Upgrade the SDK launch stage to preview. ([da38b6d](https://github.com/googleapis/js-genai/commit/da38b6df88705c8ff1ea9a2e1c5ffa596054b382))

## [0.4.0](https://github.com/googleapis/js-genai/compare/v0.3.1...v0.4.0) (2025-03-14)


### ⚠ BREAKING CHANGES

* remove the createPartFromVideoMetadata usability function.

### Features

* enable union type for Schema when calling Gemini API. ([180983c](https://github.com/googleapis/js-genai/commit/180983c05857344d00133561aeae1e7a46e3475a))
* Provide a better error message when trying to use VertexAI in browsers. ([1ab1402](https://github.com/googleapis/js-genai/commit/1ab14020720e6d0bb47da7785b74aa06fffafca2))
* Support returned safety attributes for generate_images ([a0e0fcf](https://github.com/googleapis/js-genai/commit/a0e0fcfae5b9f6be4d2c9bd2466c91628bfd8623))
* throw exception when given method is not supported in Gemini API or Vertex AI ([96ccb6f](https://github.com/googleapis/js-genai/commit/96ccb6f9d578749fb485735be7f1b164da444029))


### Bug Fixes

* remove the createPartFromVideoMetadata usability function. ([d660a7f](https://github.com/googleapis/js-genai/commit/d660a7f57d3d54239a30fca0a2aeb486b476e7e5))

## 0.3.1 (2025-03-11)

## 0.3.0 (2025-03-11)


### ⚠ BREAKING CHANGES

* Make file.upload use named parameters.

### Features

* Enable Live for Vertex AI. ([2bda9d4](https://github.com/googleapis/js-genai/commit/2bda9d407712fbdab127ee7797572ac520b32423))


### Bug Fixes


* Set web as the browser entry points for bundlers that don't support the exports key ([18cb728](https://github.com/googleapis/js-genai/commit/18cb7283665f42fc9c7243ad9b82545c551e7444))

### Miscellaneous Chores

* Make file.upload use named parameters. ([60433f4](https://github.com/googleapis/js-genai/commit/60433f41b770d3c0a1e3cbbb50a2cea985396426))
