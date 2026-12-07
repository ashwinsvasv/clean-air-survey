# Clean air on the go: game-style survey app

A mobile-first web version of the Google Form build sheet (`../survey/google-form-build-sheet.md`). It is a plain static site (HTML, CSS and JavaScript, no build step), so it runs on GitHub Pages, Vercel or any static host. Responses go into a Google Sheet you own, which you can download as CSV.

## What's in the folder

| File | What it is |
|---|---|
| `index.html`, `style.css`, `app.js` | The survey app |
| `config.js` | **The only file you edit:** paste your Google Sheet link here |
| `images/` | The four form concept drawings. `pendant.png` also shows on the concept page. Optional `hymn-feature.png` shows on the music question if you add it |
| `apps-script/Code.gs` | The script that saves each response into your Google Sheet |

## The game layer (and what it does not touch)

- The screen starts as a smoggy brown sky with an AQI meter at **420 Severe** and a grumpy mascot. Every screen you finish clears the air: the AQI falls, the sky turns blue, the smog particles thin out and the mascot cheers up.
- The survey is split into 7 levels (one per Google Form section), with a short "Level cleared!" pop-up between them.
- The end screen gives every finisher the same **Clean Air Champion** badge, confetti, a random air fact and share buttons (native share and WhatsApp).
- Nothing in the game reacts to *which* answer someone picks, only to how far they have got. The attention check (Q6a) looks exactly like every other question.

## Faithful to the build sheet

Question wording, options, scale points and order are copied from the build sheet. Rows are shuffled where the sheet says "Shuffle rows On" (Q4, Q5, Q7, Q10) and fixed where it says Off (Q6, Q8). Q10 allows each rank only once, like "Limit to one response per column". Screen-out rules are the same (consent No, under 18, over 60, other city).

**Versions 1.1.0 and 1.2.0** changes, all logged in the `app_version` column so old and new rows can be told apart:
- Single-answer questions no longer jump ahead on tap; press **Next** (fewer mis-taps).
- The "Level cleared" pop-up stays until you press **Continue**, and a small AQI message lingers after every screen.
- The concept page has the pendant picture and bullet points (same words, split up).
- The attention check is now a row inside the purchase-intention grid (`Q6a_attention`, `attention_pass` as before), not a separate page.
- New: "Do you look after anyone aged 60 or over?" (`H1_cares_for_60plus`). Only people who say Yes get the devotional-music feature questions (`H2_1` appeal, `H2_2` would use, `H2_3` more likely to buy for them; 1 to 5 agree scale).
- v1.2.0: Van Westendorp price questions (four typed prices, must rise in order, or a "would not buy at any price" box), asked before Q9. Analyse with `analysis/vw_analysis.py`.
- v1.3.0: open to any Indian city or town. People outside the four big cities choose "Another city or town" and type its name; people in a village or rural area are screened out (`non_city`). Before this, other cities were screened out (`city_other`).
- Level colours, skyline pictures and icons on some answer options.
Analyse responses with `app_version` = 1.0.0 and 1.1.0 separately, or drop the questions that changed.

Changes from the Google Form, all on purpose:
1. **True random split test.** The birth-month question (S4) is gone. Each respondent is randomly assigned to Concept A (claims only) or Concept B (certified + live sensor) when they reach the product description, and the arm is saved.
2. **"None" options are exclusive.** Ticking "None, the air feels fine all year" (Q2), "Nothing in particular" (Q3) or "None of these" (P4) clears the other ticks, and the other way round, so you can't get contradictory answers.
3. **Screened-out people are saved too**, with the reason, so you can report incidence.
4. **Extra columns** for the methodology: time on the concept screen, total time, the shuffled row order shown, and an automatic attention-check pass/fail flag.
5. One question per screen. Single-answer questions move on automatically after a tap; there is a Back button. Progress is kept on the phone if the page is refreshed.

---

## Step 1: Create the Google Sheet that receives responses (about 5 minutes)

1. Go to [sheets.new](https://sheets.new) and name the sheet, for example "Clean air survey responses".
2. In the menu choose **Extensions → Apps Script**.
3. Delete everything in the editor, paste the whole of `apps-script/Code.gs`, and click the **Save** icon.
4. Click **Deploy → New deployment**. Click the gear icon next to "Select type" and choose **Web app**.
5. Set **Execute as: Me** and **Who has access: Anyone**. Click **Deploy**.
6. Google asks you to authorise. Choose your account, then **Advanced → Go to (project name) (unsafe) → Allow**. (This warning appears for every personal script; it only gives the script access to this sheet.)
7. Copy the **Web app URL**. It ends in `/exec`.
8. Optional check: open that URL in a browser. You should see "Survey endpoint is live."

If you ever change `Code.gs`, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. That keeps the same URL.

## Step 2: Connect the app to the sheet

Open `config.js` and paste the URL between the quotes:

```js
ENDPOINT_URL: "https://script.google.com/macros/s/AKfy...your-id.../exec",
```

Until you do this, the app shows a yellow "Demo mode" bar and saves nothing.

## Step 3: Put it online

### Option A: GitHub Pages (no software needed)
1. Sign in at [github.com](https://github.com) and click **New repository**. Name it, for example, `clean-air-survey`, set it to **Public** (free Pages needs a public repo), and click **Create repository**.
2. On the new repo page click **uploading an existing file**. Drag in **everything inside** the `survey-app` folder (the files and the `images` and `apps-script` folders, not the `survey-app` folder itself). Click **Commit changes**.
3. Go to **Settings → Pages**. Under "Build and deployment", set Source to **Deploy from a branch**, Branch **main**, folder **/ (root)**, and click **Save**.
4. After a minute or two the link appears at the top of that page: `https://<your-username>.github.io/clean-air-survey/`.

### Option B: Vercel
1. Do steps 1 and 2 of Option A (the repo can be private for Vercel).
2. Sign in at [vercel.com](https://vercel.com) with GitHub and click **Add New → Project**.
3. Import the repo. Framework Preset: **Other**. Leave build and output settings empty. Click **Deploy**.
4. Your link is `https://<project-name>.vercel.app`. You can rename the project under Settings → General for a nicer link.

After any change to a file, upload it again to the repo; both GitHub Pages and Vercel redeploy by themselves.

## Step 4: Test before sharing

1. Open the live link with `?test=1` on the end, for example `https://.../clean-air-survey/?test=1`. A yellow "Test mode" bar shows, and rows are saved with `is_test = TRUE`.
2. Force each concept with `?test=1&arm=A` and `?test=1&arm=B` and check the product text differs.
3. Try each screen-out path: consent No, Under 18, Over 60, and "A village or rural area". Also try "Another city or town": the Next button should wait until a name is typed.
4. Check the rows arrive in the **Responses** tab of your sheet, then filter out or delete the `is_test = TRUE` rows before analysis.
5. Share the plain link (without `?test=1`).

## Step 5: Download the data

In the Google Sheet: **File → Download → Comma-separated values (.csv)**, with the Responses tab open.

---

## Codebook

One row per person. Text answers are stored exactly as worded in the survey.

| Column | Meaning |
|---|---|
| `received_at` | Time the sheet received the row |
| `response_id` | Random ID for the response |
| `status` | `complete` or `screened_out` |
| `screenout_reason` | `no_consent`, `age_under_18`, `age_over_60`, `non_city` (village or rural area) |
| `is_test` | `TRUE` if opened with `?test=1` (delete these) |
| `arm`, `arm_label` | `A` = Claims only, `B` = Certified + live sensor (random) |
| `started_at`, `finished_at`, `duration_sec` | Timing (use for speeders) |
| `concept_view_sec` | Seconds spent on the product description |
| `device` | `mobile` or `desktop` |
| `S1_consent`, `S2_age`, `S3_city` | Screeners. `S3_city` is one of the four big-city options, "Another city or town", or (screened out) "A village or rural area" |
| `S3_city_other` | City or town name typed by people who chose "Another city or town" (v1.3.0 onwards; clean spellings before analysis) |
| `Q1_travel` | Main travel mode |
| `Q2_bad_air_months` | Months ticked, separated by `; ` |
| `Q2_month_count` | Number of months ticked |
| `Q3_bad_air_actions`, `Q3_other_text` | Actions ticked (`; ` separated), and the "Other" text |
| `Q4_1` … `Q4_6` | 1 = Strongly disagree … 5 = Strongly agree. Row numbers follow the build sheet order |
| `Q5_1` … `Q5_4` | Same 1–5 scale |
| `Q6_1` … `Q6_3` | Same 1–5 scale (purchase intention) |
| `Q6a_attention` | Answer text for the attention row inside the Q6 grid. `attention_pass` = `TRUE` only if "Disagree" |
| `VW_too_cheap`, `VW_cheap`, `VW_expensive`, `VW_too_expensive` | Van Westendorp prices in ₹ (v1.2.0 onwards): so cheap you doubt quality / bargain / getting expensive / too expensive to consider |
| `VW_none` | `TRUE` if the person ticked "would not buy at any price" (price fields blank) |
| `H1_cares_for_60plus` | Yes / No: looks after anyone aged 60 or over (v1.1.0 onwards) |
| `H2_1`, `H2_2`, `H2_3` | Devotional-music feature, 1 to 5 agree scale; blank unless H1 = Yes (v1.1.0 onwards) |
| `Q7_1` … `Q7_9` | 1 = Not at all important … 5 = Very important |
| `Q8_1` … `Q8_5` | −3 … +3 (left word … right word) |
| `Q9_max_price` | Price band text |
| `Q10_rank_pendant`, `Q10_rank_phone_module`, `Q10_rank_hand_fan`, `Q10_rank_helmet` | Rank 1 (1st, most likely) … 4 (4th) |
| `Q10_first_choice` | The form ranked 1st |
| `Q4_row_order`, `Q5_row_order`, `Q7_row_order`, `Q10_row_order` | The shuffled order the rows were shown in (for order-effect checks) |
| `P1_gender` … `P5_glasses` | Profile questions (`P4` is `; ` separated) |

Row numbers for the grids match the build sheet: for example `Q5_2` is always "I believe the claims made about this device", whatever order it was shown in.
