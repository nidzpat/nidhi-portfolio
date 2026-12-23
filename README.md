# Nidhi Patel: Motion Design Portfolio

These are the files for Nidhi's portfolio website, hosted on GitHub Pages.

| File / folder | What it is |
|---|---|
| `index.html` | The website design. You normally never need to touch this. |
| `site-data.js` | **All the text and the project list.** Edit this to update the site. |
| `reel.mp4`, `poster.jpg` | Showreel video and its cover image |
| `work/` | Project videos (`.mp4`) and their cover images (`.jpg`) |
| `thumb.jpg` | Preview image shown when the link is shared on WhatsApp or LinkedIn |

Every change you commit goes live within about 2–3 minutes. GitHub runs `build.mjs` automatically (see the **Actions** tab). It turns `site-data.js` into the finished site, adding search-engine text, a page for every project at `/projects/<project-name>/`, `sitemap.xml` and `robots.txt`. Don't edit `build.mjs` or `.github/workflows/deploy.yml`.

**Better search results:** fill in `"desc"` for every project (1–2 sentences on the brief and what she did). It's used on the project page, in Google results and in link previews. Optional extra fields:
- `"alt"`: a description of the cover image
- `"date"`: the publish date, as `"2025-05-11"`
- `"slug"`: a custom web address for the project page

---

## Add a new project

**1. Prepare the files**
- Export the video as an MP4 under **25 MB**. For around 1–2 minutes of 1080p video, use H.264 at about 2–3 Mbps.
- Make a cover image (a still from the video) as a JPG about 1280 px wide.
- Name both files in lowercase with hyphens and no spaces, e.g. `tata-explainer.mp4` and `tata-explainer.jpg`.

**2. Upload them**
- On GitHub, open the repository, click the `work` folder, then **Add file → Upload files**.
- Drag in the two files and click **Commit changes**.

**3. Add the project to `site-data.js`**
- Open `site-data.js` and click the ✏️ pencil icon (Edit).
- Find `"projects": [`. Copy one whole block from `{` to `}` and paste it right after another block. Make sure there is a comma between blocks.
- Edit the new block:

```js
{
  "id": "p8",                         // any unique short name
  "title": "Tata Motors launch explainer",
  "category": "Explainer Videos",     // must match one of the "categories" in site-data.js
  "client": "Tata Motors",
  "year": "2025",
  "role": "Storyboard, animation",
  "tools": "After Effects, Illustrator",
  "desc": "One or two lines on the brief and what she did.",
  "video": "work/tata-explainer.mp4",
  "thumb": "work/tata-explainer.jpg",
  "link": "",                         // optional: full film on YouTube/Vimeo (https://...)
  "ai": false,                        // true shows an "AI-assisted" badge on the card
  "excerpt": false
}
```

- Click **Commit changes**.

**Video on Google Drive, YouTube or Vimeo?** Put the share link in `"link"` and leave `"video": ""`. The video then plays inside the site's own pop-up player.
- **Google Drive:** set the file's sharing to *Anyone with the link → Viewer*.
- **Covers:** Drive and YouTube supply a cover image automatically. For Vimeo, or to use a nicer cover, upload a JPG to `work/` and set `"thumb"`.

**Replacing the showreel excerpts:** the projects marked `"excerpt": true` are short clips cut from the showreel. Delete those blocks, or edit them, once her real projects are in.

**Order:** projects appear in the order they're listed in the file within each category, so move blocks up or down to reorder them.

## Change text, links or contact details

These all live in `site-data.js`:

- Name, role, tagline and intro
- `"status"`: the availability line under her name (set it to `""` to hide it)
- `"stats"`: the three highlight numbers
- `"about"`, `"skills"` and `"tools"`
- `"experience"` and `"education"`
- `"email"` and `"phone"`. Set `"showPhone": true` to display the phone number.
- `"links"`: LinkedIn, Behance, Vimeo, Instagram and a CV link. Paste full `https://` addresses. A button only appears once its link is filled in.

## If something breaks

The usual cause is a missing comma or quote in `site-data.js`. To fix it:

1. Open the file and click **History**.
2. Compare the latest change with the version before it.
3. Put the missing character back, or copy the older version and commit it again.
