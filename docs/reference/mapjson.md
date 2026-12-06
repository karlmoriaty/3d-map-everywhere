# map.json Contract

Every directory under `maps/` must contain a `map.json`. The root build script validates it and aborts on failure.

## Fields

| Field | Type | Required | Meaning |
| :--- | :--- | :--- | :--- |
| `title` | string | yes | English name, e.g. `Atlantis Resort` |
| `name` | string | yes | Short display name in Chinese |
| `summary` | string | yes | One-line description |
| `added` | `YYYY-MM-DD` | yes | Date added; determines gallery order (ascending) |
| `cover` | string | yes | Cover filename, local `png/jpg/webp` |
| `views` | array | yes | At least one entry with `label`, `file`, `alt` |

## Filename rules

`cover` and `views[].file` must match:

```
^[a-z0-9-]+\.(png|jpe?g|webp)$
```

Files must exist under `images/`. Relative paths are rejected.

## Example

```json
{
  "title": "Atlantis Resort",
  "name": "海底世界",
  "summary": "Pass through glass tunnels between coral and domes.",
  "added": "2026-11-27",
  "cover": "panorama.png",
  "views": [
    {
      "label": "Glass Tunnel",
      "file": "tunnel.png",
      "alt": "Warm-lit glass tunnel leading to the ice-cream shop"
    },
    {
      "label": "Dome Panorama",
      "file": "panorama.png",
      "alt": "Three bubble domes linked by glass tunnels"
    }
  ]
}
```

::: warning
The `name` field is the one place where Chinese text is expected — it is the map's display name in the Chinese-language gallery. Everything else follows the English-first convention.
:::

## What the build does with it

- Sorts maps by `added`, then by directory slug
- Generates the gallery chapters and cover links
- Copies declared images into `dist/media/<slug>/`
- Validates that every declared image exists before building anything

See [Architecture](/technical/architecture) for the full pipeline.
