# Interactive Whole-Home WiFi 7 & Cat6A Ethernet Simulator

A true-scale (`1/4" = 1'-0"` → `18.0 SVG units = 1 foot`) interactive 3D RF propagation simulator and pre-drywall Cat6A structured wiring planner overlaid 1:1 on the Austin Residence CAD floorplans (`A2.0`, `A2.1`, `A1.0`, `E1.0`, `E1.2`).

- **Live Viewer (GitHub Pages):** https://mikegofficial.github.io/house-internet/
- **What It Models:**
  - **4 WiFi Configurations:** Compare the **Recommended 5-AP UniFi Wired (WiFi 7)** plan against **5-AP + Garage AP-6**, **Minimal 3-AP Budget**, and your **Current Nest WiFi Pro 3-Node Wireless Mesh** (showing wireless backhaul penalty and brick/Low-E attenuation).
  - **4 RF Frequency Bands across 1st & 2nd Floors:** Toggle **Best-Band Combined**, **6 GHz (WiFi 7)**, **5 GHz (Primary)**, and **2.4 GHz (IoT / Range)** with ray-cast attenuation through interior drywall, brick exterior walls, Low-E courtyard glazing (`Door 108`), and the 18" open-web 2nd-floor trusses.
  - **Mud Room vs. Garage Hub Decision & Live Cat6A Routing:** Switch hub placement, toggle individual APs, and overlay **Tier 1 (Workstations)**, **Tier 2 (TVs & WiiM Audio)**, **Optional Tier 3 (Bedrooms)**, **Optional Tier 4 (4× Exterior Soffit PoE Cameras)**, existing doorbell drops (`EXT-NET1`, `AD-LIV-NET1`), and the **ADU 1" empty resale conduit**.
  - **Live Pre-Drywall Wiring & Hardware Budget BOM:** Dynamically calculates drop counts, pre-drywall Cat6A labor/material estimates, and move-in UniFi hardware costs.

## Running Locally

```bash
python3 -m http.server 8000
```
