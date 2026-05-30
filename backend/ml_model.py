class MLHealthAnalyzer:
    @staticmethod
    def analyze_metrics(glucose: float, haemoglobin: float, cholesterol: float) -> str:
        """
        Analyzes patient blood test results and predicts health risks.
        Returns a structured Markdown string with details.
        """
        issues = []
        recommendations = []
        overall_status = "Healthy"
        risk_level = "Low"

        # 1. Glucose Analysis (Normal fasting: 70 - 100 mg/dL)
        glucose_status = ""
        if glucose < 70:
            glucose_status = "Hypoglycemia (Low Blood Sugar)"
            issues.append("Low blood glucose levels (< 70 mg/dL).")
            recommendations.append("Increase complex carbohydrate intake and consult a physician regarding hypoglycemia.")
            risk_level = "Moderate" if risk_level == "Low" else risk_level
        elif 70 <= glucose <= 100:
            glucose_status = "Optimal"
        elif 100 < glucose <= 125:
            glucose_status = "Prediabetes"
            issues.append("Elevated fasting blood glucose indicating Prediabetes (101-125 mg/dL).")
            recommendations.append("Adopt a low-glycemic diet, reduce refined sugar intake, and engage in regular aerobic exercise.")
            risk_level = "Moderate" if risk_level != "High" else "High"
        else:
            glucose_status = "Diabetic Range"
            overall_status = "Diabetic Risk"
            risk_level = "High"
            issues.append("Critically high blood glucose indicating Diabetic Risk (>= 126 mg/dL).")
            recommendations.append("Consult an endocrinologist for a diagnostic HbA1c test and medical evaluation immediately.")

        # 2. Haemoglobin Analysis (Normal: 12.0 - 17.5 g/dL)
        haemoglobin_status = ""
        if haemoglobin < 8.0:
            haemoglobin_status = "Severe Anemia"
            overall_status = "Critical / Anemic"
            risk_level = "High"
            issues.append("Severe anemia indicated by critical haemoglobin deficiency (< 8.0 g/dL).")
            recommendations.append("Urgent consultation with a hematologist is advised. Iron infusion or supplementation may be required.")
        elif 8.0 <= haemoglobin < 12.0:
            haemoglobin_status = "Anemia / Borderline Low"
            issues.append("Low haemoglobin levels indicating mild-to-moderate Anemia.")
            recommendations.append("Increase intake of iron-rich foods (red meat, spinach, legumes) paired with Vitamin C, and screen for ferritin levels.")
            risk_level = "Moderate" if risk_level != "High" else "High"
        elif 12.0 <= haemoglobin <= 17.5:
            haemoglobin_status = "Optimal"
        else:
            haemoglobin_status = "Elevated (Polycythemia Risk)"
            issues.append("Slightly elevated haemoglobin. This can indicate dehydration or erythrocytosis.")
            recommendations.append("Ensure optimal hydration levels. Consult a physician if levels remain high.")
            risk_level = "Moderate" if risk_level != "High" else "High"

        # 3. Cholesterol Analysis (Normal: < 200 mg/dL)
        cholesterol_status = ""
        if cholesterol < 200:
            cholesterol_status = "Optimal"
        elif 200 <= cholesterol < 240:
            cholesterol_status = "Borderline High"
            issues.append("Borderline high total cholesterol level (200-239 mg/dL).")
            recommendations.append("Incorporate heart-healthy fats (omega-3s), soluble fiber (oats, avocados), and limit saturated fat consumption.")
            risk_level = "Moderate" if risk_level != "High" else "High"
        else:
            cholesterol_status = "High Hypercholesterolemia"
            overall_status = "High Cholesterol" if overall_status == "Healthy" else f"{overall_status} & High Cholesterol"
            risk_level = "High"
            issues.append("High total cholesterol levels (>= 240 mg/dL), raising cardiovascular risk.")
            recommendations.append("Consult a doctor for a full lipid panel (HDL, LDL, Triglycerides). Consider discussing lipid-lowering therapies.")

        # Determine overall assessment message
        if not issues:
            assessment = "### 🟢 Health Status: Optimal\n\nAll blood test markers are within their standard physiological reference ranges."
            recommendations.append("Maintain your current balanced diet, hydration, and regular exercise routine. Routine screen recommended annually.")
        else:
            status_color = "🔴" if risk_level == "High" else "🟡"
            assessment = f"### {status_color} Health Status: {overall_status} ({risk_level} Risk)\n\n"
            assessment += "**Identified Deviations:**\n" + "\n".join([f"- {issue}" for issue in issues])

        # Diagnostic Table
        table = f"""
| Marker | Value | Ref Range | Status |
| :--- | :--- | :--- | :--- |
| **Glucose** | {glucose} mg/dL | 70 - 100 | {glucose_status} |
| **Haemoglobin** | {haemoglobin} g/dL | 12.0 - 17.5 | {haemoglobin_status} |
| **Cholesterol** | {cholesterol} mg/dL | < 200 | {cholesterol_status} |
"""

        # Actionable recommendations formatting
        recs_str = "**Recommended Actions:**\n" + "\n".join([f"1. {r}" for r in recommendations])

        # Combined AI output
        report = f"{assessment}\n\n{table}\n\n{recs_str}"
        return report
