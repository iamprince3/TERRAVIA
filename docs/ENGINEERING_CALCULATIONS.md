# Sustainable Engineering Calculations & Simulation Methodology

**Project:** TERRAVIA  
**Simulation Module:** `src/simulation/engineeringModel.ts`, `src/world/solarGeometry.ts`  
**Important Notice:** Every quantitative energy, daylighting, rainwater, and irrigation indicator in TERRAVIA is **synthetic and simulated** for architectural education. These models do **not** represent Sula Vineyards' actual metered utility performance or physical MEP engineering drawings.

---

## 1. Nashik Solar Position & Irradiance Model (`solarGeometry.ts`)

- **Reference Coordinates:** Latitude $\phi = 19.9975^\circ\text{ N}$, Longitude $\lambda = 73.7431^\circ\text{ E}$.
- **Seasonal Solar Declination ($\delta$):**
  - Winter Harvest (`Nov–Feb`): $-18.5^\circ$
  - Dry Summer (`Mar–May`): $+16.5^\circ$
  - Southwest Monsoon (`Jun–Sep`): $+14.0^\circ$
- **Solar Altitude ($\alpha$) & Azimuth ($A$):**
  $$\sin\alpha = \sin\phi \sin\delta + \cos\phi \cos\delta \cos\omega$$
  where hour angle $\omega = (t_{\text{solar}} - 12)\cdot 15^\circ$.
- **Seasonal Global Horizontal Irradiation (GHI) & Clearness Index ($K_t$):**
  - Winter Harvest: $5.35\text{ kWh/m}^2/\text{day}$ ($K_t = 0.72$)
  - Dry Summer: $6.45\text{ kWh/m}^2/\text{day}$ ($K_t = 0.76$)
  - SW Monsoon: $3.75\text{ kWh/m}^2/\text{day}$ ($K_t = 0.44$)

---

## 2. Conceptual Rooftop Solar PV Generation

- **Default Collector Footprint:** $A_{\text{pv}} = 1{,}420\text{ m}^2$ (distributed across the winery barrel wing roof and pergola carport canopies, tilted $18^\circ$ SSW).
- **Module STC Efficiency:** $\eta_{\text{STC}} = 21.2\%$ ($\text{Installed Capacity} = A_{\text{pv}} \cdot \eta_{\text{STC}} \approx 301.0\text{ kWp}$).
- **System Performance Ratio:** $\text{PR} = 0.80$ (accounting for inverter loss, thermal derating in Deccan summers, wiring, and dust/soiling).
- **Instantaneous Output ($\text{kW}$):**
  $$P_{\text{pv}}(t) = I_{\text{tilt}}(t) \cdot A_{\text{pv}} \cdot \eta_{\text{STC}} \cdot \text{PR}$$
- **Operational $\text{CO}_2\text{e}$ Avoided:** Uses the Central Electricity Authority (CEA) India weighted average grid emission factor of $0.716\text{ kg CO}_2\text{e}/\text{kWh}$.

---

## 3. Conceptual Building & Winery Electrical Demand

Hourly estate demand models three transparent load components scaled by seasonal cooling multiplier ($1.00$ Winter, $1.38$ Summer, $0.92$ Monsoon):
1. **Winery Process & Cold Storage Chillers:** $36\text{ kW}$ baseload + afternoon thermal peak ($+22\text{ kW}$ Gaussian peak around 14:30).
2. **Hospitality Tasting Pavilion & HVAC:** $24\text{ kW}$ daytime operating load + late-afternoon visitor peak ($10:00\text{–}22:00$), dropping to $8\text{ kW}$ overnight.
3. **Architectural & Pathway Lighting:** $9.5\text{ kW}$ during evening/night hours, $2.5\text{ kW}$ daytime auxiliary.

---

## 4. Natural Daylighting & Passive Shading Analysis

- **Window-to-Wall Ratio (WWR):** $0.56$ on the Tasting Pavilion glazed elevations.
- **Overhang & Pergola Shading Factor ($S_{\text{shade}}$):** $0.34$ combining $2.2\text{ m}$ terracotta eaves, south louvered teak screens, and the cantilevered pergola.
- **Estimated Pavilion Interior Illuminance ($\text{lux}$):**
  $$E_{\text{int}}(t) = E_{\text{ext}}(t) \cdot 0.048 \cdot \text{WWR} \cdot (1 - 0.45 \cdot S_{\text{shade}})$$
- **Useful Daylight Illuminance (UDI):** Percentage of daylight hours falling comfortably within $300\text{–}3{,}000\text{ lux}$ without excessive glare.

---

## 5. Rainwater Harvesting & Landscape Drip Irrigation Balance

- **Monthly Nashik Rainfall Baseline:** Representative 12-month cycle totaling $1{,}092\text{ mm/yr}$, with $>75\%$ concentrated across June–September (Jun $192\text{ mm}$, Jul $318\text{ mm}$, Aug $274\text{ mm}$, Sep $196\text{ mm}$).
- **Catchment Area & Composite Runoff:** $A_{\text{catch}} = 3{,}250\text{ m}^2$ (roofs + courtyard hardscape), composite runoff coefficient $C_{\text{comp}} = 0.74$, and $92\%$ net collection efficiency after $8\%$ first-flush filtration bypass:
  $$Q_{\text{harvest}, m} = \frac{R_m}{1000} \cdot A_{\text{catch}} \cdot 0.74 \cdot 0.92\quad [\text{m}^3/\text{month}]$$
- **Vineyard Drip Irrigation Demand:**
  - Modeled estate block area: $A_{\text{vine}} = 3.6\text{ ha}$ ($36{,}000\text{ m}^2$).
  - Winegrape crop coefficient $K_c = 0.65$ delivered via high-efficiency drip emitters ($\eta_{\text{drip}} = 0.90$):
    $$D_m = \max\!\left(0,\; \frac{\text{ET}_{o,m} \cdot (0.65 / 0.90) \cdot 30.4}{1000} A_{\text{vine}} - R_{\text{eff}, m}\right)$$
  - Buffered monthly against a conceptual $650\text{ m}^3$ retention cistern to compute annual rainwater self-sufficiency percentage.
