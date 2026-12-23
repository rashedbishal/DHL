# DHL App Adaptation Plan — Short Version

**Updated:** 2026-12-23

## Approved for implementation now

### Proper floor-plan support

Add dedicated floor-plan support to the project CMS and public project pages:

- create floor-plan records linked to each project;
- store a web preview and optional downloadable PDF;
- allow title, unit type, floor range, sort order, bedroom and bathroom fields;
- add create, edit and delete controls in the project admin;
- show a labeled Floor Plans section on the public project page;
- separate floor-plan records from ordinary project gallery photos.

## Planned for a later implementation phase

- normalize and import the client project data;
- create stable project IDs;
- resolve duplicate S.M Garden and combined Mannaf Villa/Haque Plaza records;
- confirm and normalize handover, ongoing and upcoming project status;
- map folder and filename information to the CMS;
- create a project-data import/check process;
- classify and optimize all approved project, gallery and floor-plan images;
- convert approved raster assets to WebP;
- remove demo/placeholder projects before launch;
- test all public and admin workflows with real data.

## Project data that already matches the app

- handover projects → Handover Project
- ongoing projects → Ongoing Project
- upcoming projects → Upcoming Project
- project names, addresses and locations can be mapped after confirmation
- existing project descriptions, unit details, facilities and tags cover most basic project fields

## Changes that do not require a migration

- normal project records;
- project status;
- project address and location;
- descriptions;
- project unit details;
- facilities and tags;
- ordinary project gallery images.

## Decisions still required

- Whether a plan needs a PDF download
- Whether plan previews are WebP or JPG
- Which plan fields are mandatory
- Whether unit-plan records should be visible only to ongoing projects

Full technical detail is in [APP_ADAPTATION_REPORT.md](./APP_ADAPTATION_REPORT.md).

