# Road to Doomsday - Vol. 09

Merged Vol. 08 content (99 titles, 92 expanded bilingual editorial drafts, 44 character profiles) with Vol. 07 TMDB build integration. Seven titles remain overview/provisional.

## Deploy
1. Extract the update ZIP and upload all files to the existing repository root, overwriting matching names. Do not upload the ZIP or dist directory.
2. Vercel Production environment must contain TMDB_READ_TOKEN (API Read Access Token). Preview is optional. Never commit or share it.
3. Commit to main. vercel.json sets build command `node build-media.mjs`, output directory `dist`, no install command. If dashboard overrides interfere, set framework Other, build command `node build-media.mjs`, output `dist`.
4. Inspect Vercel Build Logs for `Media build: ...`. Open the deployed library, a recap, and a character profile. If no token is present, the build uses illustrations; invalid authentication or zero resolved titles with a token fails the build rather than silently shipping a broken upgrade.

The token is only read during the build, and is never emitted in client JavaScript. Image URLs are resolved by exact title/year or actor-name matching. Missing/ambiguous results use original illustrated fallbacks. Actor photos are explicitly labeled; exact in-costume photos require individually reviewed assets in approved-media.json. No images are downloaded or mirrored. Homepage uses available Endgame/Infinity War backdrop plus original Doom illustration.

TMDB attribution: https://developer.themoviedb.org/docs/faq ; third-party rights may apply. Buy Me a Popcorn is a disabled design preview, no payment URL or money collection until licensing and hosting/payment terms are confirmed.

Tested locally with mocked API responses and no token. Actual API coverage requires live Vercel build. No production credentials used here.
