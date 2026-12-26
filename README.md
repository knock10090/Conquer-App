# Conquer

A responsive personal fitness journal, ready to host as a static GitHub Pages app.

## Publish
1. Create a GitHub repository named `Conquer`.
2. Extract the ZIP. Upload the contents of this folder (including `.nojekyll`) to the root of the repository, not an additional nested directory.
3. Open the repository's Settings > Pages. Select Deploy from a branch, then select your main branch and /(root). Save.
4. Once Pages publishes, open the provided GitHub Pages URL. On iPhone, open it in Safari and choose Share > Add to Home Screen.

GitHub Pages docs: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

## Logs and privacy
Training data and measurements stay in browser local storage. The package starts without actual recorded measurements. Enter your initial measurements on the Stats tab. The preset benchmarks are adjustable, not medical requirements. GitHub Pages is normally public; anyone can see the app source, artwork and preset goals. Do not upload backup files or personal logs to your repository. Make sure you have permission to publish the supplied artwork. Export local backups from Program regularly; imported backups replace local data. Logs from the existing hosted version are not automatically transferred to GitHub Pages; export a JSON backup from that version and import it here.

The service worker caches static assets for offline use after a successful first load. All data is local, and clearing browser/app data may erase logs.

## Updating a live Conquer installation
Before changing the repo, export a JSON backup from Program. Replace the existing app files (and add the new icon files). Keep the same GitHub Pages address, and your existing workouts should remain available because the data key has not changed. Refresh once Pages republishes; service worker v7 updates the cache. iOS may retain the original home-screen icon, so if it still shows the old C, add the app to your Home Screen again after making a backup. Do not clear your browser/app data to update.

## Difficulty and progression
Each strength exercise has a 1–5 difficulty rating. Rate after completing and logging working sets. The previous session's working target is shown before the next session's sets; a new recommendation appears after rating your current exercise. Under Program > Program settings choose Easy, Medium, Hard or Insane. Mode changes the progression pace, not the need for good form and recovery. Suggestions are optional; they do not automatically change your log. The app uses completed, rated sets, increases reps/time before load, and requires two successful easy sessions at the same load before suggesting a small load increase. High difficulty means hold or reduce effort, regardless of mode. Use the same exercise variation/equipment for comparable results. No training to failure or maximal lifting required.

Background: ACSM 2026 resistance training guidelines (https://acsm.org/resistance-training-guidelines-update-2026/) and AHA 2023 resistance exercise scientific statement (https://pmc.ncbi.nlm.nih.gov/articles/PMC11209834/). Conquer's four intensity algorithms are custom heuristic suggestions, not clinical recommendations.

## New in 1.2
- Monday weigh-in cards and calendar reminders; completed Monday records appear in Stats.
- Monthly clothing fitment check-ins for pants, shirt, fit, belt and notes. The first Monday is a check-in reminder; any date in that month may be used.
- Hydration tab with a one-gallon (128 US fl oz) default tracking target, quick amounts, custom entry, previous dates, blue meter and undo. Adjust the target in Program. Never force a fluid quota; drink according to your needs and clinician-directed limits.
- Pull-up type is recorded per set (strict, band, machine, or other assisted). Band colors are not standardized and the app never assigns numerical resistance based on color. Assisted and strict reps are separate in Stats; older records lacking assistance type remain unclassified unless a positive assistance amount was logged. Your existing JSON backups remain compatible.

## New in 1.3
- Enter daily creatine taken (grams) and protein consumed (grams) in Training or Hydration. Both views share the same per-date totals. These are records, not recommended intake amounts.
- Check Sauna selected in Training to reveal session duration, optional start time, optional temperature in Fahrenheit, and optional cool-down time. Add or remove individual sessions; daily and weekly minutes update from actual duration entries. Unchecking sauna hides the rounds without deleting them; older yes/no logs still work.
- Stats shows monthly nutrition averages for logged days, sauna days, rounds, and actual logged time. JSON and CSV exports include the new records.
- No fixed heat-exposure protocol is prescribed; sauna time, tolerance, and medical considerations vary. See Cleveland Clinic's sauna safety guidance: https://health.clevelandclinic.org/sauna-benefits.

## New in 1.4
- Removed the repeated preparation header before the program starts. The regular week and phase appear on or after the start date.
- Workout type dropdown fills its card width on both mobile and desktop.
- Daily Metformin taken and Sunday TRT taken checkboxes record actual user-entered medication status on the selected date. They are independent of workout completion and are never checked automatically. Stats and exports include the log. These checkboxes do not give dosage or missed-dose advice.

## New in 1.5
- Daily nutrition, supplements and medications share one card in Training and Hydration. The existing daily Metformin and Sunday TRT checkboxes reveal optional dose (free text including unit), time, and notes fields. No dose is prefilled or recommended. Details persist by date. Stats and CSV export checked medication entries with recorded dose/time; JSON backups retain all details.
- A small external-reference icon appears next to each strength exercise and mobility stretch, and conditioning workout when applicable. Exercises with variations (squat, deadlift, pull-up, ride or walk) open a choice of the relevant examples. The links were sourced from Muscle & Strength, NASM, physical therapy/healthcare exercise libraries, and Peloton. External guides require internet access and open in a separate tab without changing your Conquer log.

## New in 1.6
- Fixed weekly split starting Monday December 28, 2026 (or your chosen start date): Strength A on Monday, Strength B on Wednesday, Strength C on Friday, military calisthenics + Bike on Tuesday, military calisthenics + Tread on Thursday, both Peloton machines on Saturday, and recovery/mobility on Sunday. The weekly split continues beyond May.
- Strength days include a 10-minute Peloton warm-up and a 10-minute finisher on the other machine. Each cardio block has independent actual minutes, distance, heart rate, effort and completion fields. Saturday has two 20-minute blocks and an optional light circuit.
- Military circuits have actual reps or seconds, per-round completion and 1–5 difficulty ratings. Start with two rounds; add an optional third as recovery allows. Bodyweight coaching suggests controlled reps or time rather than additional loads. Exercise reference links include direct guides or exercise-specific video searches.
- Stats include Strength C, logged cardio minutes across the mixed sessions, Bike/Tread totals, and completed military calisthenics sessions. CSV and JSON exports include the new records.
- Previous workout types remain selectable under Previous program for reviewing/editing historical sessions. Existing exercise identifiers, local storage key and JSON schema version remain compatible. If a date already has a saved workout type, it retains that type; select Use scheduled to switch views. Switching types does not delete previous session records. Export a backup before updating.
- Foundation weeks use two strength working sets, then three as tolerated. Leave good reps in reserve, don't force your planned cardio time or extra rounds, and rest or scale back as needed.
