# Interactive Whole-Home WiFi 7, Smurf-Tube (ENT) & Cat6A Ethernet Simulator

A true-scale (`1/4" = 1'-0"` → `18.0 SVG units = 1 foot`) interactive 3D RF propagation simulator, **no-attic Smurf-Tube (`1"`/`1.5"`/`2"` ENT) + Pre-Slab `Schedule 40 PVC` conduit schematic**, and pre-drywall Cat6A structured wiring planner overlaid 1:1 on the Austin Residence CAD floorplans (`A2.0`, `A2.1`, `A1.0`, `E1.0`, `E1.2`).

- **Live Viewer (GitHub Pages):** https://mikegofficial.github.io/house-internet/
- **What It Models:**
  - **4 WiFi Configurations:** Compare the **Recommended 5-AP UniFi Wired (WiFi 7)** plan against **6-AP Max (+Garage AP-6)**, **Minimal 3-AP Budget**, and **Baseline Nest WiFi Pro 3-Node Wireless Mesh** (showing wireless backhaul penalty and brick/Low-E attenuation).
  - **4 RF Frequency Bands across 1st & 2nd Floors:** Toggle **Best-Band Combined**, **6 GHz (WiFi 7)**, **5 GHz (Primary)**, and **2.4 GHz (IoT / Range)** with ray-cast attenuation through interior drywall, brick exterior walls, Low-E courtyard glazing (`Door 108`), and 18" open-web 2nd-floor trusses.
  - **Smurf-Tube (`ENT`) & Pre-Slab `Sch 40 PVC` Conduit Overlay (No-Attic / No-Crawlspace Future-Proofing):**
    - **Pre-Pour Slab & Underground `Sch 40 PVC`:** `1.25"` ISP fiber entry, `1.5"` Carport slab/trench trunk to `ADU Hub 304`, `1.25"` ADU resale ISP stub, `1"` Office floating-desk slab floor box (`FB: DESK PWR+DATA`), Island & Sofa floor boxes, and `1"` Garage/Carport EV charger stubs.
    - **Vertical Risers & In-Wall `ENT` Smurf Tubes:** `2× 2"` 1F-to-2F risers to the 2nd-Floor Pull Box, `1.5"` Garage ceiling trunk, `1.5" ENT` at all 5 TVs (for fiber HDMI + Cat6A), and `1" ENT` at all 6 ceiling AP rings, workstations, and soffit PoE cameras.
    - **3-Way Main Hub Comparison:** Toggle **Mud Room (Conditioned)** vs. **Garage Shared Wall** vs. **Under-Stair Closet 107**, plus acoustic staggered-stud wall and 2F headboard pocket-door (`207`/`208`) framing callouts.
  - **Live Pre-Drywall Conduit, Wiring & Move-In Hardware BOM:** Dynamically calculates drop counts, smurf-tube/PVC rough-in costs, and move-in UniFi hardware totals.

## Running Locally

```bash
python3 -m http.server 8000
```
