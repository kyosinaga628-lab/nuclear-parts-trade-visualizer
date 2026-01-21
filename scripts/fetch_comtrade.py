#!/usr/bin/env python3
"""
UN Comtrade API Data Fetcher for Nuclear Parts Trade (HS Code 8401)

This script fetches international trade data for nuclear reactor components
from the UN Comtrade database and exports it as JSON for visualization.
"""

import json
import os
from datetime import datetime
from pathlib import Path

try:
    import comtradeapicall
    HAS_COMTRADE = True
except ImportError:
    HAS_COMTRADE = False
    print("Warning: comtradeapicall not installed. Using sample data mode.")

# HS Codes for nuclear parts
HS_CODES = {
    "8401": "Nuclear reactors and parts",
    "840110": "Nuclear reactors",
    "840120": "Machinery for isotopic separation",
    "840130": "Fuel elements (cartridges), non-irradiated",
    "840140": "Parts of nuclear reactors"
}

# Major trading countries (ISO3 codes)
MAJOR_COUNTRIES = [
    "USA", "FRA", "RUS", "CHN", "JPN", "KOR", "DEU", "GBR", "CAN", "IND",
    "UKR", "SWE", "ESP", "CZE", "FIN", "BEL", "NLD", "CHE", "AUS", "ZAF",
    "BRA", "ARG", "MEX", "PAK", "IRN", "ARE", "SAU", "TUR", "POL", "HUN"
]

# Years to fetch
YEARS = list(range(2015, 2025))

def fetch_comtrade_data(subscription_key=None):
    """Fetch data from UN Comtrade API."""
    if not HAS_COMTRADE:
        return None
    
    all_data = []
    
    for year in YEARS:
        print(f"Fetching data for year {year}...")
        try:
            # Use preview function (no key required, limited to 500 records)
            # For full data, use getFinalData with subscription key
            if subscription_key:
                df = comtradeapicall.getFinalData(
                    subscription_key,
                    typeCode='C',
                    freqCode='A',
                    clCode='HS',
                    period=str(year),
                    reporterCode=None,
                    cmdCode='8401',
                    flowCode='M,X',
                    partnerCode=None,
                    partner2Code=None,
                    customsCode=None,
                    motCode=None,
                    maxRecords=100000,
                    format_output='JSON',
                    aggregateBy=None,
                    breakdownMode='classic',
                    countOnly=None,
                    includeDesc=True
                )
            else:
                # Preview mode - limited data
                df = comtradeapicall.previewFinalData(
                    typeCode='C',
                    freqCode='A',
                    clCode='HS',
                    period=str(year),
                    reporterCode=None,
                    cmdCode='8401',
                    flowCode='M,X',
                    partnerCode=None,
                    partner2Code=None,
                    customsCode=None,
                    motCode=None,
                    maxRecords=500,
                    format_output='JSON',
                    aggregateBy=None,
                    breakdownMode='classic',
                    countOnly=None,
                    includeDesc=True
                )
            
            if df is not None and len(df) > 0:
                records = df.to_dict('records')
                all_data.extend(records)
                print(f"  Retrieved {len(records)} records for {year}")
            else:
                print(f"  No data found for {year}")
                
        except Exception as e:
            print(f"  Error fetching {year}: {e}")
    
    return all_data

def generate_sample_data():
    """Generate realistic sample data for demonstration."""
    import random
    random.seed(42)
    
    data = []
    
    # Country coordinates for map display
    country_coords = {
        "USA": {"lat": 39.8, "lng": -98.5, "name": "United States"},
        "FRA": {"lat": 46.6, "lng": 2.3, "name": "France"},
        "RUS": {"lat": 55.8, "lng": 37.6, "name": "Russia"},
        "CHN": {"lat": 35.0, "lng": 103.0, "name": "China"},
        "JPN": {"lat": 36.0, "lng": 138.0, "name": "Japan"},
        "KOR": {"lat": 36.5, "lng": 127.8, "name": "South Korea"},
        "DEU": {"lat": 51.0, "lng": 10.5, "name": "Germany"},
        "GBR": {"lat": 54.0, "lng": -2.0, "name": "United Kingdom"},
        "CAN": {"lat": 56.0, "lng": -106.0, "name": "Canada"},
        "IND": {"lat": 22.0, "lng": 78.0, "name": "India"},
        "UKR": {"lat": 49.0, "lng": 32.0, "name": "Ukraine"},
        "SWE": {"lat": 62.0, "lng": 15.0, "name": "Sweden"},
        "ESP": {"lat": 40.0, "lng": -4.0, "name": "Spain"},
        "CZE": {"lat": 49.8, "lng": 15.5, "name": "Czech Republic"},
        "FIN": {"lat": 64.0, "lng": 26.0, "name": "Finland"},
        "BEL": {"lat": 50.5, "lng": 4.5, "name": "Belgium"},
        "NLD": {"lat": 52.5, "lng": 5.75, "name": "Netherlands"},
        "CHE": {"lat": 47.0, "lng": 8.2, "name": "Switzerland"},
        "AUS": {"lat": -25.0, "lng": 135.0, "name": "Australia"},
        "ZAF": {"lat": -29.0, "lng": 25.0, "name": "South Africa"},
        "BRA": {"lat": -10.0, "lng": -55.0, "name": "Brazil"},
        "ARG": {"lat": -34.0, "lng": -64.0, "name": "Argentina"},
        "MEX": {"lat": 23.0, "lng": -102.0, "name": "Mexico"},
        "ARE": {"lat": 24.0, "lng": 54.0, "name": "UAE"},
        "SAU": {"lat": 24.0, "lng": 45.0, "name": "Saudi Arabia"},
        "TUR": {"lat": 39.0, "lng": 35.0, "name": "Turkey"},
        "POL": {"lat": 52.0, "lng": 20.0, "name": "Poland"},
        "HUN": {"lat": 47.0, "lng": 20.0, "name": "Hungary"}
    }
    
    # Base trade values (in millions USD) - reflects real-world patterns
    base_exports = {
        "USA": 2500, "FRA": 3200, "RUS": 2800, "DEU": 1800, "JPN": 1500,
        "KOR": 1200, "GBR": 900, "CAN": 800, "CHE": 600, "SWE": 500,
        "CZE": 400, "CHN": 350, "BEL": 300, "NLD": 250, "ESP": 200
    }
    
    base_imports = {
        "CHN": 3500, "IND": 1800, "KOR": 1500, "JPN": 1200, "USA": 1000,
        "GBR": 900, "ARE": 800, "SAU": 700, "TUR": 600, "BRA": 500,
        "UKR": 450, "FIN": 400, "CZE": 350, "HUN": 300, "POL": 250,
        "MEX": 200, "ARG": 150, "ZAF": 120, "AUS": 100
    }
    
    # HS code distribution
    hs_distribution = {
        "840110": 0.15,  # Nuclear reactors
        "840120": 0.20,  # Isotopic separation machinery
        "840130": 0.25,  # Fuel elements
        "840140": 0.40   # Parts
    }
    
    hs_names = {
        "840110": "Nuclear reactors",
        "840120": "Isotopic separation machinery",
        "840130": "Fuel elements (non-irradiated)",
        "840140": "Parts of nuclear reactors"
    }
    
    # Trade flow relationships (exporter -> importers with weight)
    trade_flows = {
        "FRA": [("CHN", 0.3), ("IND", 0.2), ("GBR", 0.15), ("KOR", 0.1), ("ARE", 0.1)],
        "USA": [("JPN", 0.25), ("KOR", 0.2), ("CHN", 0.15), ("IND", 0.1), ("GBR", 0.1)],
        "RUS": [("CHN", 0.35), ("IND", 0.25), ("TUR", 0.15), ("HUN", 0.1)],
        "DEU": [("CHN", 0.2), ("FRA", 0.15), ("GBR", 0.15), ("USA", 0.1), ("JPN", 0.1)],
        "JPN": [("USA", 0.3), ("CHN", 0.2), ("KOR", 0.15), ("GBR", 0.1)],
        "KOR": [("ARE", 0.3), ("SAU", 0.2), ("USA", 0.15), ("CHN", 0.1)],
        "CAN": [("USA", 0.4), ("CHN", 0.2), ("IND", 0.15), ("KOR", 0.1)],
        "GBR": [("CHN", 0.2), ("IND", 0.15), ("USA", 0.15), ("FRA", 0.1)]
    }
    
    for year in YEARS:
        # Year-over-year growth factor (with some variation)
        year_factor = 1 + (year - 2015) * 0.03 + random.uniform(-0.05, 0.05)
        
        # Generate bilateral trade flows
        for exporter, partners in trade_flows.items():
            if exporter not in base_exports:
                continue
                
            for importer, weight in partners:
                base_value = base_exports[exporter] * weight * year_factor
                
                for hs_code, hs_weight in hs_distribution.items():
                    # Add randomness to make data more realistic
                    value = base_value * hs_weight * random.uniform(0.7, 1.3)
                    value = round(value * 1_000_000)  # Convert to actual USD
                    
                    if value > 100000:  # Only include significant trades
                        # Export record
                        data.append({
                            "year": year,
                            "reporterCode": exporter,
                            "reporterDesc": country_coords.get(exporter, {}).get("name", exporter),
                            "reporterLat": country_coords.get(exporter, {}).get("lat", 0),
                            "reporterLng": country_coords.get(exporter, {}).get("lng", 0),
                            "partnerCode": importer,
                            "partnerDesc": country_coords.get(importer, {}).get("name", importer),
                            "partnerLat": country_coords.get(importer, {}).get("lat", 0),
                            "partnerLng": country_coords.get(importer, {}).get("lng", 0),
                            "flowCode": "X",
                            "flowDesc": "Export",
                            "cmdCode": hs_code,
                            "cmdDesc": hs_names[hs_code],
                            "primaryValue": value,
                            "netWgt": round(value / random.uniform(50, 200)),  # Approximate weight
                            "qty": round(value / random.uniform(10000, 50000))
                        })
                        
                        # Corresponding import record
                        data.append({
                            "year": year,
                            "reporterCode": importer,
                            "reporterDesc": country_coords.get(importer, {}).get("name", importer),
                            "reporterLat": country_coords.get(importer, {}).get("lat", 0),
                            "reporterLng": country_coords.get(importer, {}).get("lng", 0),
                            "partnerCode": exporter,
                            "partnerDesc": country_coords.get(exporter, {}).get("name", exporter),
                            "partnerLat": country_coords.get(exporter, {}).get("lat", 0),
                            "partnerLng": country_coords.get(exporter, {}).get("lng", 0),
                            "flowCode": "M",
                            "flowDesc": "Import",
                            "cmdCode": hs_code,
                            "cmdDesc": hs_names[hs_code],
                            "primaryValue": round(value * random.uniform(1.02, 1.08)),  # CIF vs FOB
                            "netWgt": round(value / random.uniform(50, 200)),
                            "qty": round(value / random.uniform(10000, 50000))
                        })
    
    return data

def process_data(raw_data):
    """Process and structure data for visualization."""
    
    # Aggregate by year, reporter, partner, flow, commodity
    aggregated = {}
    
    for record in raw_data:
        year = record.get("year") or record.get("period")
        reporter = record.get("reporterCode")
        partner = record.get("partnerCode")
        flow = record.get("flowCode")
        cmd = record.get("cmdCode")
        value = record.get("primaryValue", 0)
        
        key = (year, reporter, partner, flow, cmd)
        
        if key not in aggregated:
            aggregated[key] = {
                "year": int(year) if year else 0,
                "reporter": reporter,
                "reporterName": record.get("reporterDesc", reporter),
                "reporterLat": record.get("reporterLat", 0),
                "reporterLng": record.get("reporterLng", 0),
                "partner": partner,
                "partnerName": record.get("partnerDesc", partner),
                "partnerLat": record.get("partnerLat", 0),
                "partnerLng": record.get("partnerLng", 0),
                "flow": flow,
                "flowName": record.get("flowDesc", flow),
                "commodity": cmd,
                "commodityName": record.get("cmdDesc", HS_CODES.get(cmd, cmd)),
                "value": 0,
                "weight": 0,
                "quantity": 0
            }
        
        aggregated[key]["value"] += value or 0
        aggregated[key]["weight"] += record.get("netWgt", 0) or 0
        aggregated[key]["quantity"] += record.get("qty", 0) or 0
    
    return list(aggregated.values())

def calculate_statistics(data):
    """Calculate summary statistics."""
    stats = {
        "totalExports": 0,
        "totalImports": 0,
        "yearlyTotals": {},
        "topExporters": {},
        "topImporters": {},
        "commodityBreakdown": {},
        "years": sorted(list(set(r["year"] for r in data if r["year"])))
    }
    
    for record in data:
        year = record["year"]
        value = record["value"]
        flow = record["flow"]
        reporter = record["reporter"]
        cmd = record["commodity"]
        
        if year not in stats["yearlyTotals"]:
            stats["yearlyTotals"][year] = {"exports": 0, "imports": 0}
        
        if flow == "X":
            stats["totalExports"] += value
            stats["yearlyTotals"][year]["exports"] += value
            stats["topExporters"][reporter] = stats["topExporters"].get(reporter, 0) + value
        else:
            stats["totalImports"] += value
            stats["yearlyTotals"][year]["imports"] += value
            stats["topImporters"][reporter] = stats["topImporters"].get(reporter, 0) + value
        
        stats["commodityBreakdown"][cmd] = stats["commodityBreakdown"].get(cmd, 0) + value
    
    # Sort and limit top countries
    stats["topExporters"] = dict(sorted(stats["topExporters"].items(), key=lambda x: -x[1])[:20])
    stats["topImporters"] = dict(sorted(stats["topImporters"].items(), key=lambda x: -x[1])[:20])
    
    return stats

def main():
    """Main execution function."""
    print("=" * 60)
    print("Nuclear Parts Trade Data Fetcher")
    print("=" * 60)
    
    # Determine output directory
    script_dir = Path(__file__).parent
    output_dir = script_dir.parent / "data"
    output_dir.mkdir(exist_ok=True)
    
    # Try fetching from API first
    subscription_key = os.environ.get("COMTRADE_API_KEY")
    
    if HAS_COMTRADE and subscription_key:
        print("\nFetching data from UN Comtrade API...")
        raw_data = fetch_comtrade_data(subscription_key)
    elif HAS_COMTRADE:
        print("\nNo API key found. Trying preview mode (limited data)...")
        raw_data = fetch_comtrade_data(None)
    else:
        raw_data = None
    
    # Fall back to sample data if API fails
    if not raw_data:
        print("\nUsing generated sample data for demonstration...")
        raw_data = generate_sample_data()
    
    print(f"\nTotal raw records: {len(raw_data)}")
    
    # Process data
    print("Processing data...")
    processed_data = process_data(raw_data)
    print(f"Processed records: {len(processed_data)}")
    
    # Calculate statistics
    print("Calculating statistics...")
    stats = calculate_statistics(processed_data)
    
    # Prepare output
    output = {
        "metadata": {
            "generated": datetime.now().isoformat(),
            "source": "UN Comtrade" if HAS_COMTRADE and subscription_key else "Sample Data",
            "hsCodes": HS_CODES,
            "years": stats["years"]
        },
        "statistics": stats,
        "trades": processed_data
    }
    
    # Save to file
    output_file = output_dir / "nuclear_trade.json"
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2, ensure_ascii=False)
    
    print(f"\nData saved to: {output_file}")
    print(f"Total trade records: {len(processed_data)}")
    print(f"Years covered: {min(stats['years'])} - {max(stats['years'])}")
    print(f"Total exports: ${stats['totalExports']:,.0f}")
    print(f"Total imports: ${stats['totalImports']:,.0f}")
    print("=" * 60)

if __name__ == "__main__":
    main()
