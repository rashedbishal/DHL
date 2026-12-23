# DHL Application Adaptation Report

**Last updated:** 2026-12-23
**Status:** Assessment complete; dedicated floor-plan support approved for implementation. Other adaptations remain planned.
**Related dossier:** [PROJECT_DOSSIER.md](./PROJECT_DOSSIER.md)

## 1. Executive summary

The supplied assets can support an initial real-project rollout, but they are not in a CMS-ready normalized format.

The application already matches the main project taxonomy:

- Handover Project
- Ongoing Project
- Upcoming Project

The project name and address can be partially imported from filenames and folder names. The following work is still required:

1. normalize project names, statuses and locations;
2. resolve duplicate and combined project records;
3. add project IDs and a structured spreadsheet/import process;
4. classify project photographs, floor plans and source artwork;
5. decide whether floor plans need a dedicated CMS structure;
6. convert approved raster assets to WebP before production use;
7. supply missing project metadata and page content.

No application changes are required merely to add project records that use the existing fields. A basic floor-plan display can use the existing project gallery. A clickable, labeled, unit-specific floor-plan section requires additional database and CMS work.

---

## 2. Direct data mapping

| Supplied source | Existing application target | Adaptation required |
|---|---|---|
| Handover folder | `Handover Project` | Map folder only; do not store folder name as project name |
| Ongoing folder | `Ongoing Project` | Map folder only |
| Empty upcoming folder | `Upcoming Project` | No asset records can be imported |
| Folder/filename project name | `projects.name` | Normalize spelling and remove numbering/address noise |
| Address text in filename | `projects.address` | Verify and preserve the full address |
| District/city in address | `locations.name` | Create a location record and use the relationship |
| Exterior/project JPG/JPEG | Thumbnail or gallery image | Select one approved cover and convert to WebP |
| Ground/type/floor JPG/JPEG | Gallery or dedicated plan | Keep as floor plan only after role assignment |
| AI/CDR source | Source archive | Do not publish directly; export approved WebP/JPEG/PDF |
| `For Logo.jpeg` | `site_settings.logo` | Use only as temporary fallback |

---

## 3. Required application changes

### A1 — Data normalization

Status: pending

- create a normalized project table from the approved client spreadsheet;
- generate stable project IDs using `DHL-001`, `DHL-002`, and so on;
- preserve original asset names in an import mapping file until migration is verified;
- normalize location values to district/city rather than copying full addresses;
- remove numbering prefixes such as `01.` and `02.` from project names;
- classify spelling variants into one canonical project name.

No migration is needed for project names, addresses or statuses.

### A2 — Resolve duplicate and ambiguous records

Status: requires client confirmation

| Issue | Proposed temporary handling | Final handling |
|---|---|---|
| S.M Garden exists under 03 and 06 | Import once | Import twice only if the client confirms two distinct projects |
| Mannaf Villa and Haque Plaza are in one filename | Keep as unresolved | Split into separate records if they are separate projects |
| Handover 08 is not present | Do not infer | Import only after confirmation |
| Rose Garden, Ansaries Garden and A.H.M.R Garden have no status metadata | Keep in incoming staging | Assign confirmed Handover/Ongoing/Upcoming status |
| Duplicate S.M Garden JPG/JPG and AI/CDR exports | Mark as duplicate source | Keep approved exports only in CMS |

### A3 — Dedicated floor-plan support

Status: approved for implementation

The existing `ProjectImage` gallery can display all floor-plan JPGs immediately. It does not provide:

- plan title;
- plan category;
- unit type;
- image labels in the CMS;
- filtering between photos and plans;
- unit-size or bedroom information linked to the exact plan.

If a separate floor-plan section is required, add:

- a `project_plans` table or polymorphic plan records;
- fields for title, unit type, floor range, bedroom, bathroom and sort order;
- plan image and optional PDF download;
- admin create/edit/delete controls;
- public project-plan cards with the full plan view.

Do not place plan metadata into project descriptions or filenames only.

### A4 — Data import workflow

Status: pending

Add an approved spreadsheet import or repeatable import command that:

- validates required project fields;
- validates status names;
- rejects duplicate project names and IDs;
- maps location names to location IDs;
- maps facilities/tags to existing IDs;
- maps approved images to thumbnails or galleries;
- reports missing images and metadata;
- supports dry-run preview before database changes.

Manual CMS entry is acceptable for a small launch set, but a structured CSV/XLSX import will reduce source-of-truth ambiguity.

### A5 — Image ingestion and optimization

Status: partially available

The existing `ImageOptimizer`:

- converts supported uploads to WebP;
- resizes oversized raster images;
- applies JPEG EXIF orientation;
- stores project thumbnails and galleries in status folders.

The following remains:

- bulk conversion of supplied JPG/AI/CDR exports;
- role classification for each image;
- archive handling for AI/CDR originals;
- duplicate detection;
- file-name normalization;
- a production upload/import script with a dry-run report.

AI and CDR files must not be uploaded directly through browser image fields.

### A6 — Existing schema checks

No migration is currently required for:

- project status;
- project address;
- project size/floors/dates;
- descriptions;
- basic gallery images;
- location;
- facilities and tags.

Potential schema changes are limited to:

- dedicated floor-plan/unit-plan support;
- structured unit-type records if the client requires them;
- a document table if brochures/PDF downloads are in scope;
- explicit project media-role metadata if galleries need photo/plan filtering.

---

## 4. Image dimension and container audit

### 4.1 Exact application specifications

| Slot | Recommended source | Shape | Server upload limit | Current format rule |
|---|---|---|---|---|
| Project thumbnail/card | 1200 x 1600 px | 3:4 portrait | 300 KB | WebP only |
| Project gallery | 1920 x 1080 px | 16:9 | 2048 KB | WebP only |
| Home banner | 1920 x 1080 or 2560 x 1080 | 16:9 or 21:9 | 300 KB | WebP only |
| Media card | 1200 x 630 px | 1.91:1 | 300 KB | WebP only |
| Gallery photo | 1920 x 1080 or 1080 x 1350 | 16:9 or 4:5 | 300 KB | WebP only |
| Popup | 800 x 800 or 600 x 800 | 1:1 or 3:4 | 300 KB | WebP only |
| About hero | 1920 x 1080 px | 16:9 | 4096 KB | JPEG/PNG/WebP |
| About story | 1200 x 1000 px | 6:5 | 4096 KB | JPEG/PNG/WebP |
| Managing Director photo | 1080 x 1350 px | 4:5 | 300 KB | WebP only |
| Director photo | 800 x 800 px | 1:1 | 300 KB | WebP only |
| Testimonial photo | 400 x 400 px | 1:1 | 300 KB | WebP only |
| Career banner | 1920 x 1080 px | 16:9 | 300 KB | WebP only |
| Logo | SVG preferred; 600 x 160 px PNG fallback | transparent | 4096 KB | JPEG/PNG/WebP |

The frontend also warns on wrong ratios or undersized project thumbnails. It does not block uploads.

### 4.2 Supplied asset audit

The 17 handover raster images were audited:

- 12 are approximately 3:4, closely matching project thumbnails;
- 2 are approximately 4:5;
- 1 is approximately 4:3;
- 1 is approximately 2:3;
- 1 is a small 574 x 454 combined/low-resolution image.

Implications:

- most handover files can become 1200 x 1600 project thumbnails after cropping;
- some edge-cropped images may lose important architectural detail;
- the 574 x 454 combined Mannaf/Haque image is unsuitable as a final project thumbnail;
- source sizes are much larger than necessary and range from about 94 KB to 10 MB.

The 30 raster assets identified for ongoing projects include project photos and floor-plan exports:

- 10 approximate 3:4 and are suitable after crop/resize for project thumbnails;
- 2 approximate 4:5;
- 4:3 exports exist for several plan documents;
- many floor plans are tall or nearly square and should not be forced into project-card ratios;
- floor-plan exports are too large and/or proportioned as source documents, not final web-card images.

No upcoming raster assets exist.

### 4.3 Matching decision

The dimensions of supplied raster source files are generally not wrong for final use because most are source/rendering images, not CMS exports. They do not match the exact recommended slots and must be cropped or exported.

Required transformation:

1. retain original source files;
2. select final use for every raster;
3. crop/resize only the approved web copy;
4. export WebP;
5. verify that the final file is within the relevant upload limit;
6. preserve a separate floor-plan PDF or high-resolution source for detail.

---

## 5. Content and data changes

No current UI field requires all project fields to be filled. However, for a credible real-project website, at minimum require:

- name;
- project ID;
- status;
- address;
- location;
- thumbnail;
- description;
- handover/construction date;
- floors;
- size;
- price or an explicit “price on request” decision;
- gallery;
- facilities.

Descriptions and unit details can be added later, but the project should not publish unverified values.

---

## 6. Implementation backlog

- [ ] Create approved project import spreadsheet
- [ ] Resolve S.M Garden duplicate
- [ ] Resolve Mannaf Villa / Haque Plaza filename
- [ ] Confirm missing Handover 08
- [ ] Normalize project names and locations
- [ ] Assign project IDs
- [ ] Classify all floor plans and project photographs
- [ ] Export approved images to WebP
- [ ] Decide dedicated floor-plan feature
- [ ] Implement floor-plan feature if approved
- [ ] Implement or verify bulk import
- [ ] Import handover and ongoing projects
- [ ] Import upcoming projects after assets arrive
- [ ] Replace demo/placeholder records
- [ ] Run real-data QA

