# Gelatinas Pro: third-party shaders

The files in this folder are adaptations of Shadertoy shaders. They are **not** covered by
the rest of the AMBIENT source. Each file keeps its own license and author credit in its header.

| File | Work | Author | License | Original |
| --- | --- | --- | --- | --- |
| `proteanClouds.ts` | Protean clouds | nimitz | CC BY-NC-SA 3.0 | https://www.shadertoy.com/view/3l23Rh |
| `ether.ts` | Ether | nimitz | CC BY-NC-SA 3.0 | https://www.shadertoy.com/view/MsjSW3 |
| `starNest.ts` | Star Nest | Pablo Roman Andrioli (Kali) | MIT | https://www.shadertoy.com/view/XlfGRj |
| `creation.ts` | Creation by Silexars | Danilo Guanabara | CC BY-NC-SA 4.0 | https://www.shadertoy.com/view/XsXXDn |
| `cyberFuji.ts` | Cyber Fuji 2020 | kaiware007 | CC BY-NC-SA 4.0 | https://www.shadertoy.com/view/Wt33Wf |
| `seascape.ts` | Seascape | Alexander Alekseev (TDM) | CC BY-NC-SA 3.0 | https://www.shadertoy.com/view/Ms2SD1 |

Changes made for AMBIENT: ported to the engine's `render(p, t)` entry point, wired to the
speed, scale, intensity and complexity controls, and bounded loops for mobile GPUs.

The CC BY-NC-SA files may not be used commercially, and their adaptations must be shared under
the same license. To ship AMBIENT commercially, remove these files or obtain permission from
their authors.
