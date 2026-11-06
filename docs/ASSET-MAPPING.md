# Asset Mapping

Source: `images.zip` (folder `public/image`).

**These photos belong to Grace Hotel, one hotel on the platform. They are hotel data, not app branding.** A hotel's photos are uploaded to cloud storage (Cloudinary) and shown from the database. They are not bundled inside the mobile app or dashboard. The originals are kept only as development seed material in `database/prisma/seed/assets/grace-hotel/`, resized first.

The platform's own logo, icons and onboarding illustrations go in `client/mobile/assets/` and `client/admin/public/`.

Room-type names are **PLACEHOLDER** until Grace Hotel confirms them.

| Original file                                   | Size (px) | Clean name                                | Intended use                              | Notes                                                      |
| ----------------------------------------------- | --------- | ----------------------------------------- | ----------------------------------------- | ---------------------------------------------------------- |
| `grace hotel.jpg`                               | 746x1280  | `hotel/grace-hotel-exterior.jpg`          | Hotel cover and gallery, splash/welcome   | Portrait; crop for wide cards                              |
| `welcome to grace hotel.jpg`                    | 746x1280  | duplicate                                 | Not used                                  | Same size and bytes as above; keep one copy                |
| `single room.jpg`                               | 1080x973  | `rooms/single-room.jpg`                   | Room type: Single (placeholder)           |                                                            |
| `double rooms.jpg`                              | 1060x936  | `rooms/double-room.jpg`                   | Room type: Double (placeholder)           |                                                            |
| `premium rooms.jpg`                             | 1072x1127 | `rooms/premium-room.jpg`                  | Room type: Premium (placeholder)          |                                                            |
| `suite room.jpg`                                | 330x220   | `rooms/suite-room.jpg`                    | Room type: Suite (placeholder)            | Low resolution; request a better photo                     |
| `vvip room.jpg`                                 | 330x220   | `rooms/vvip-room.jpg`                     | Room type: VVIP (placeholder)             | Low resolution; request a better photo                     |
| `froffetional meeting hall.jpg`                 | 369x220   | `spaces/meeting-hall.jpg`                 | Meeting hall listing (V2)                 | Low resolution; filename typo; request a better photo      |
| `photo_2025-12-10_12-42-36.jpg`                 | 1920x2560 | to be reviewed                            | Possible gallery or onboarding image      | Check content and permission before use                    |
| `Hotel booking system architecture diagram.png` | 1024x1536 | `docs/images/old-architecture.png`        | Documentation history only                | Old React/Express/SQLite design                            |
| `ChatGPT Image Dec 18, 2025...png`              | 1024x1536 | `docs/images/old-architecture-colour.png` | Documentation history only                | Same old design                                            |
| `ChatGPT Image Dec 9, 2025...png`               | 1024x1536 | to be reviewed                            | Not yet inspected                         |                                                            |
| `Gemini_Generated_Image_...png`                 | 832x1248  | to be reviewed                            | Not yet inspected                         | AI-generated images must not be shown as real hotel photos |
| `clear-storage.html`                            | -         | not used                                  | Old web tool for clearing browser storage | Not needed in the mobile app                               |

## Rules

1. Only real photographs may be shown as a hotel's photographs. Each hotel's photos appear only on that hotel's listing.
2. AI-generated images may be used for onboarding illustrations only and are never labelled as the hotel.
3. Missing logos: no platform logo and no Grace Hotel logo were supplied, so a text placeholder is used until they are provided. The sign in the exterior photo must not be cropped out and reused as a logo. The platform needs its own name and logo, separate from any hotel.
4. Every image needs a fallback placeholder when it fails to load.
5. Mobile images are resized to about 1080 px on the long edge, JPEG or WebP.
6. Demo hotels (DEMO) use clearly labelled placeholder images, never another real hotel's photos.

## Still needed from the hotel

- Platform logo and app name (vector or high-resolution PNG)
- Grace Hotel logo (vector or high-resolution PNG)
- Better photos: suite, VVIP, meeting hall, lobby, restaurant, bathrooms
- Written permission to publish all photos
