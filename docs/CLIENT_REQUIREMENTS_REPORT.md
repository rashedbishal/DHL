# DHL Client Requirements Report

**Last updated:** 2026-12-23
**Status:** Draft for team-lead review
**Related dossier:** [PROJECT_DOSSIER.md](./PROJECT_DOSSIER.md)

## 1. Purpose

This report lists everything the client must provide or approve for a complete and accurate production website. It distinguishes:

- **Blockers:** required before project launch;
- **High priority:** required for full pages and project detail;
- **Recommended:** improves website quality but is not required to create a basic project record.

The team should approve this report before sending it to Daffodil Homes Ltd.

---

## 2. Critical blockers

### C1 — Official logo package

Please provide:

- primary horizontal logo;
- inverse/white logo for dark backgrounds;
- SVG vector logo;
- transparent PNG fallback;
- one square favicon/app icon;
- written approval of logo colors and usage.

The temporary `For Logo.jpeg` must not be treated as final until the client approves it.

**Recommended logo output:**

- primary SVG: transparent background
- PNG fallback: approximately 600 x 160 px
- favicon: 512 x 512 px PNG
- image file size: preferably below 200 KB
- no watermark or background unless it is intentionally part of the logo

### C2 — Complete project spreadsheet

Please provide one row for every project. Do not send project data only through filenames or folders.

Required columns:

```text
project_id
name
status
address
district_location
google_map_url
project_size
floors
price
construction_start_date
handover_date
description
surroundings
apartment_size
bedroom
bathroom
balcony
kitchen
living_dining
parking
garage_no
garage_size
apartment_direction
facilities
tags
featured
cover_image_filename
gallery_image_filenames
floor_plan_titles
floor_plan_filenames
youtube_video_id_or_url
```

Required values:

- status must be `Handover`, `Ongoing` or `Upcoming`;
- project ID must be a stable unique code;
- date fields may be free text such as `2027`, `Mar 2027` or `06 Mar 2027`;
- price must be either a number or an explicit decision that price is not public;
- project names must match approved spelling exactly.

### C3 — Approval of project identity

Please confirm:

- whether Daffodil S.M Garden under folders 03 and 06 is one project or two;
- whether Daffodil Mannaf Villa and Daffodil Haque Plaza are separate projects;
- whether a missing Handover 08 project exists;
- the complete and final list of handover projects;
- the complete and final list of ongoing projects;
- whether Rose Garden, Ansaries Garden and Daffodil A.H.M.R Garden are ongoing, upcoming or handover projects;
- whether `Shwapnu Bilash` and other named assets are final project names;
- which address text should be shown on the website.

Until confirmed, duplicate or combined project names must not be entered as separate final records.

### C4 — Approved project images

For every project, please mark one final:

- cover/thumbnail image;
- construction/exterior/gallery image set;
- upcoming project rendering if applicable;
- floor-plan export for each unit type.

Do not provide only original folders. Provide a web-ready export set and retain originals separately.

### C5 — Company contact information

Please provide final values for:

- office address;
- office phone;
- secondary phone;
- enquiry email;
- WhatsApp number;
- Facebook URL;
- Instagram URL;
- LinkedIn URL;
- YouTube URL;
- X/Twitter URL;
- office hours;
- trade license number;
- copyright text;
- Google Maps location/share link.

Placeholder values must not remain live.

---

## 3. Required content

### 3.1 Homepage

- final hero headline and subheading;
- home About text;
- company statistics;
- featured project list;
- approved banner images and titles;
- approved testimonials;
- optional announcement/popup image and link.

### 3.2 About and leadership

- final About page headline and story;
- About page hero image;
- About story image;
- Managing Director name and designation;
- Managing Director photo;
- Managing Director message;
- final director names;
- final director positions;
- director biographies;
- director education/experience/achievements;
- director photos;
- LinkedIn/profile links where applicable.

### 3.3 Services

- approved final service names;
- service descriptions;
- service features;
- work process text;
- why-work-with-us text;
- approved section images.

### 3.4 Projects

- official project names;
- project descriptions;
- surroundings;
- project size;
- floor count;
- construction and handover dates;
- apartment/unit sizes;
- bedrooms;
- bathrooms;
- balconies;
- kitchens;
- living/dining area;
- parking;
- garage number and size;
- apartment direction;
- facilities;
- project tags;
- YouTube video IDs or links;
- Google Maps links.

### 3.5 Gallery and media

- approved gallery photos by category;
- project handover photos;
- project inauguration photos;
- construction photos;
- event and activity photos;
- gallery titles and descriptions;
- approved MP4 gallery videos;
- media coverage titles;
- media outlets/types;
- publication URLs;
- publication dates if required;
- media article images.

### 3.6 Career

- career page heading and text;
- no-openings message;
- default enquiry email;
- career hero image;
- current job postings;
- job title, department, location, employment type, experience and salary;
- approved CV upload file guidance.

### 3.7 Legal and SEO

- final privacy policy;
- final terms of service;
- final refund/cancellation policy;
- SEO title and description for Home, About, Services, Projects, Gallery, Media, Career and Contact;
- canonical domain;
- Google and Bing verification values if required.

---

## 4. Required image formats and dimensions

### 4.1 Project images

**Project cover/thumbnail**

- shape: exactly 3:4, upright. The CMS refuses any other shape (decided 2027-01-02)
- recommended: 1500 x 2000 px, at least 1200 x 1600 px
- format: JPG, PNG or WebP
- file size: any normal photo; it is made smaller before upload (1 MB limit)
- show the whole building, with some sky above and some ground below, and no text or logo
- background and transparent pixels are not required

**Project gallery image**

- the same rules as the cover: exactly 3:4, upright, 1500 x 2000 px

### 4.2 Site-wide images

All images may be JPG, PNG or WebP. They are made smaller before upload, so the limit of 1 MB needs no work from you.

| Image type | Recommended dimensions | Ratio | Format | CMS limit |
|---|---|---|---|---|
| Home banner | 1500 x 2000 | Exactly 3:4, upright | JPG, PNG or WebP | 1 MB |
| About hero | 1920 x 1080 | 16:9 | JPG, PNG or WebP | 1 MB |
| About story | 1200 x 1000 | 6:5 | JPG, PNG or WebP | 1 MB |
| Career banner | 1920 x 1080 | 16:9 | JPG, PNG or WebP | 1 MB |
| Gallery landscape | 1920 x 1080 | 16:9 | JPG, PNG or WebP | 1 MB |
| Gallery portrait | 1080 x 1350 | 4:5 | JPG, PNG or WebP | 1 MB |
| Media card | 1200 x 630 | 1.91:1 | JPG, PNG or WebP | 1 MB |
| Popup | 800 x 800 or 600 x 800 | 1:1 or 3:4 | JPG, PNG or WebP | 1 MB |
| Managing Director | 1080 x 1350 | 4:5 | JPG, PNG or WebP | 1 MB |
| Director | 1080 x 1350 | 4:5 | JPG, PNG or WebP | 1 MB |
| Testimonial | 400 x 400 | 1:1 | JPG, PNG or WebP | 1 MB |

Videos for the Gallery page: MP4 (best), MOV or AVI, up to 10 MB.

### 4.3 Floor plans

Please provide:

- one readable web image per plan;
- preferred format: high-quality PDF plus WebP/JPG preview;
- preview image: at least 1920 px on the longest side;
- label each preview with the exact unit/plan name;
- keep text legible at 100% browser zoom;
- retain AI/CDR/PDF originals in a separate source archive.

Floor-plan JPG exports should not be uploaded without the project and unit label confirmed.

### 4.4 Logo

- preferred format: SVG
- PNG fallback: transparent background
- recommended PNG fallback: approximately 600 x 160 px
- favicon: 512 x 512 px
- CMS image limit: 4096 KB

`For Logo.jpeg` is not a final transparent logo source.

### 4.5 File-size policy

The CMS has hard limits as shown above. For the lightest practical website:

- icon, favicon and testimonial assets: target below 50 KB;
- logo/people assets: target below 200 KB;
- cover cards and fixed banners: target under 300 KB;
- project gallery and detailed photography: 300–800 KB, and never over 2048 KB.

A strict 50 KB limit is not suitable for project photography or detailed floor-plan previews because it would reduce quality. The user-facing requirement should use the CMS limits and the quality targets above.

---

## 5. Video and document formats

- gallery videos: MP4 preferred; MOV/AVI accepted only as source;
- video size: maximum 50 MB;
- YouTube: provide 11-character video IDs or normal YouTube links;
- CV uploads: PDF preferred;
- brochure: PDF preferred;
- floor-plan source: PDF or AI/CDR source plus web preview;
- avoid ZIP files where individual media links are expected.

---

## 6. Assets already received

### Handover

The 17 received JPEG files provide candidate cover or gallery photography for handover projects. Most are approximately 3:4, with a few 4:5 and other ratios.

The client must confirm:

- whether each filename is the final project;
- which images are approved as cover or gallery;
- missing projects;
- final project data and addresses.

### Ongoing

The ongoing folder provides candidate project photos and floor-plan exports for:

- Daffodil Green;
- Daffodil T.M Garden;
- Daffodil S.M Garden;
- Daffodil Rojonighondha;
- Rose Garden;
- Ansaries Garden;
- Daffodil A.H.M.R Garden.

The JPG exports vary widely in ratio and are mostly not exact 16:9 or 3:4 web assets. They can be converted after final use is approved.

AI/CDR originals are source files and are not suitable for direct web upload.

### Upcoming

No files or project records were supplied in the upcoming folder.

### Logo

The fallback logo JPEG is received but not confirmed.

---

## 7. Requested delivery package

Please provide one organized package:

```text
01_project_data.xlsx
02_page_content.docx or approved shared document
03_logo/
04_handover_projects/
05_ongoing_projects/
06_upcoming_projects/
07_floor_plans/
08_gallery/
09_directors/
10_media/
11_career/
12_social_and_contact/
```

Inside each project folder:

```text
<project-id>/
  metadata confirmed in the spreadsheet
  cover/
  gallery/
  floor-plans/web/
  floor-plans/source/
  video/
```

File names should use lowercase project IDs and hyphenated names, for example:

```text
dhl-001-cover.webp
dhl-001-exterior-01.webp
dhl-001-ground-floor.webp
```

---

## 8. Minimum data for a launchable project

A project should not be launched until:

- name is approved;
- project ID is confirmed;
- status is confirmed;
- address/location is confirmed;
- cover image is approved;
- at least basic description is approved;
- date or “not applicable/not announced” is confirmed;
- price policy is confirmed;
- all unit details and floor plans are confirmed before they are published.

