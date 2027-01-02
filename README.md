# Bench Notes

Bench Notes brings together 12 weeks of jewellery-making notes, from sawing and soldering to stone setting and platinum work. Each week is a Markdown file you can read on GitHub, edit in a text editor, or compare with the handwritten pages in the local app.

**[Browse all 12 weeks](Index.md)** · [Start with Week 1](Week-1.md) · [View the scans and illustrations](images/)

The GitHub Pages site is read-only and shows only the original sketches. You can browse, search, compare scans and view todos. Run the app locally to switch to refined illustrations, edit notes, check off tasks, export files or restore a backup.

## Run the app locally

You need Python 3.8 or newer and a modern browser. The app uses the Python standard library and includes its Markdown renderer. No package installation or build step is needed.

On macOS, double-click **Open Bench Notes.command** in the project folder. To start from a fresh checkout in Terminal, run

```sh
git clone https://github.com/zakk666/Jewelry_Notes.git
cd Jewelry_Notes
python3 server.py
```

On Windows, use `py -3 server.py` for the last command. If you already have the project, run just the server command from its folder.

The server opens the app in your browser and prints a local address starting with `http://127.0.0.1:`. If the browser doesn't open, copy that address into it. Keep the terminal open while you work. Wait for **Saved to disk** before pressing **Ctrl+C** in the terminal to stop the server.

## Read and compare

- Press **/** to search across all weeks. **Enter** opens the first result and **Esc** clears the search.
- Choose **Notes**, **Illustrations**, or **Handwritten pages** to change views. Click an image to enlarge it and use the arrow keys to move through the gallery.
- Select **Compare** to see the converted notes beside the handwritten pages. Scroll either pane or use the page picker. The app matches headings, steps, and figures, so alignment is approximate where the transcription condenses several pages.
- Switch between **Original sketch** and **Refined illustration** across all weeks. The app defaults to original sketches and remembers your choice. Check the handwritten pages for dimensions and depth marks because the redraws aren't to scale.

## Edit and track todos

Choose **Edit notes** to edit Markdown with a live preview. In **Compare** mode, the handwritten pages take the place of the preview. Select **Done** to return to the formatted notes.

Use the **Todo** toolbar button on selected lines or type Markdown tasks directly.

```markdown
- [ ] Check the seat depth against the original sketch
- [x] Polish the inside of the ring
```

Open **All todos** in the sidebar to see tasks grouped by week. You can hide completed tasks, tick a checkbox, or select the task text to jump to its place in the notes. Checking a task updates the corresponding weekly file.

## Save and back up

The app autosaves to [Week-1.md](Week-1.md) through [Week-12.md](Week-12.md). **Cmd+S** or **Ctrl+S** saves immediately. Saving changes local files only. Commit and push those changes separately to update GitHub.

If you edit a file outside the app, reload the browser before continuing. If the app detects a conflicting change on disk, it stops the save. Export your browser edits before reloading so you can reconcile both versions.

**Backup & restore** lets you download one week as Markdown or all weeks as a JSON backup. The JSON contains text and image references. Keep the [images folder](images/) with the notes for a complete copy.

| Action | What it replaces |
| --- | --- |
| Discard changes | Reverts the current week to when you opened the editor, including autosaved edits made since then. |
| Restore this week’s original notes | Replaces the current week with the bundled text from [notes.js](notes.js). |
| Restore from a backup | Replaces all 12 weekly files with the contents of the selected JSON backup. |
