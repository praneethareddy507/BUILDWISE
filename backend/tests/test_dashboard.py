import pytest
from datetime import date, timedelta
from decimal import Decimal

from test_projects import (
    admin_headers,
    project_data,
    created_project,
)

from test_labour import (
    labourer_data,
    created_labourer,
)

from test_reports import (
    add_expense,
    financial_data,
)

from test_contracts import (
    approved_application,
    contract_data,
    generated_contract,
)

from test_tender_applications import (
    application_data,
    created_application,
)

from test_tenders import (
    tender_data,
    created_tender,
)

from test_construction import (
    contractor_data,
    created_contractor,
)


def money(value):
    return Decimal(str(value))


def get_dashboard(client, admin_headers):
    response = client.get(
        "/dashboard/summary",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    return response.json()


def get_financial_summary(
    client, admin_headers, project_id
):
    response = client.get(
        f"/projects/{project_id}/financial-summary",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    return response.json()


@pytest.fixture
def project_with_payment(
    client, admin_headers, created_labourer
):
    labourer_id = created_labourer["id"]

    start_date = date.today() - timedelta(days=3)
    end_date = date.today() - timedelta(days=1)

    statuses = ["Present", "Present", "Half Day"]

    for index, status in enumerate(statuses):
        attendance_date = start_date + timedelta(
            days=index
        )

        response = client.post(
            "/attendance",
            json={
                "labourer_id": labourer_id,
                "attendance_date": attendance_date.isoformat(),
                "status": status,
            },
            headers=admin_headers,
        )

        assert response.status_code == 201, response.text

    response = client.post(
        "/payments/generate",
        json={
            "labourer_id": labourer_id,
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "paid_amount": 1500,
            "payment_method": "Cash",
        },
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    return {
        "project_id": created_labourer["project_id"],
        "payment": response.json(),
    }


def test_dashboard_summary(client, admin_headers):
    summary = get_dashboard(client, admin_headers)

    required_sections = [
        "date",
        "projects",
        "labour",
        "contractors",
        "tenders",
        "contracts",
        "financial_summary",
    ]

    for section in required_sections:
        assert section in summary


def test_dashboard_date(client, admin_headers):
    summary = get_dashboard(client, admin_headers)

    assert summary["date"] == date.today().isoformat()


def test_dashboard_project_count(
    client, admin_headers, project_data
):
    before = get_dashboard(client, admin_headers)

    response = client.post(
        "/projects/",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    after = get_dashboard(client, admin_headers)

    assert (
        after["projects"]["total"]
        == before["projects"]["total"] + 1
    )

    assert (
        after["projects"]["planning"]
        == before["projects"]["planning"] + 1
    )


def test_dashboard_budget_calculation(
    client, admin_headers, project_data
):
    before = get_dashboard(client, admin_headers)

    response = client.post(
        "/projects/",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    after = get_dashboard(client, admin_headers)

    difference = (
        money(after["financial_summary"]["total_budget"])
        - money(before["financial_summary"]["total_budget"])
    )

    assert difference == money(
        project_data["estimated_budget"]
    )


def test_dashboard_expense_aggregation(
    client, admin_headers, created_project
):
    before = get_dashboard(client, admin_headers)

    add_expense(
        client,
        admin_headers,
        created_project["id"],
        25000,
    )

    after = get_dashboard(client, admin_headers)

    difference = (
        money(after["financial_summary"]["total_expenses"])
        - money(before["financial_summary"]["total_expenses"])
    )

    assert difference == 25000


def test_dashboard_total_cost(client, admin_headers):
    summary = get_dashboard(client, admin_headers)

    finance = summary["financial_summary"]

    expected = (
        money(finance["total_expenses"])
        + money(finance["total_labour_cost"])
    )

    assert money(finance["total_project_cost"]) == expected


def test_dashboard_remaining_budget(
    client, admin_headers
):
    summary = get_dashboard(client, admin_headers)

    finance = summary["financial_summary"]

    expected = (
        money(finance["total_budget"])
        - money(finance["total_project_cost"])
    )

    assert money(finance["remaining_budget"]) == expected


def test_dashboard_labour_payment_balance(
    client, admin_headers
):
    summary = get_dashboard(client, admin_headers)

    finance = summary["financial_summary"]

    assert money(finance["total_labour_cost"]) == (
        money(finance["total_labour_paid"])
        + money(finance["total_labour_pending"])
    )


def test_dashboard_attendance(
    client, admin_headers, created_labourer
):
    before = get_dashboard(client, admin_headers)

    response = client.post(
        "/attendance",
        json={
            "labourer_id": created_labourer["id"],
            "attendance_date": date.today().isoformat(),
            "status": "Present",
        },
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    after = get_dashboard(client, admin_headers)

    assert (
        after["labour"]["present_today"]
        == before["labour"]["present_today"] + 1
    )


def test_project_status_analytics(
    client, admin_headers, created_project
):
    response = client.get(
        "/dashboard/project-status",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    statuses = {
        item["status"]: item["count"]
        for item in response.json()
    }

    assert statuses["Planning"] >= 1

    summary = get_dashboard(client, admin_headers)

    assert sum(statuses.values()) == (
        summary["projects"]["total"]
    )


def test_tender_application_analytics(
    client, admin_headers, created_application
):
    response = client.get(
        "/dashboard/tender-analytics",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    statuses = {
        item["status"]: item["count"]
        for item in response.json()
    }

    assert statuses["Submitted"] >= 1


def test_project_report_labour_aggregation(
    client, admin_headers, project_with_payment
):
    project_id = project_with_payment["project_id"]

    response = client.get(
        f"/dashboard/project-report/{project_id}",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    report = response.json()
    finance = report["financial_summary"]

    assert money(finance["total_labour_cost"]) == 2000
    assert money(finance["total_labour_paid"]) == 1500
    assert money(finance["total_labour_pending"]) == 500
    assert money(finance["total_project_cost"]) == 2000

    assert report["labour_summary"]["total_labourers"] == 1
    assert report["labour_summary"]["attendance_records"] == 3


def test_project_report_combined_cost(
    client, admin_headers, project_with_payment
):
    project_id = project_with_payment["project_id"]

    add_expense(
        client, admin_headers, project_id, 25000
    )

    response = client.get(
        f"/dashboard/project-report/{project_id}",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    finance = response.json()["financial_summary"]

    assert money(finance["total_expenses"]) == 25000
    assert money(finance["total_labour_cost"]) == 2000
    assert money(finance["total_project_cost"]) == 27000
    assert money(finance["remaining_budget"]) == 973000


def test_project_report_contract_count(
    client, admin_headers, generated_contract
):
    project_id = generated_contract["project_id"]

    response = client.get(
        f"/dashboard/project-report/{project_id}",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    construction = response.json()["construction_summary"]

    assert construction["total_contracts"] == 1
    assert construction["total_tenders"] == 1


def test_financial_summary_endpoint(
    client, admin_headers, financial_data
):
    summary = get_financial_summary(
        client,
        admin_headers,
        financial_data["id"],
    )

    assert money(summary["estimated_budget"]) == 1000000
    assert money(summary["total_expenses"]) == 75000
    assert money(summary["total_boq_estimate"]) == 35000
    assert money(summary["total_project_cost"]) == 75000
    assert money(summary["remaining_budget"]) == 925000


def test_financial_summary_labour(
    client, admin_headers, project_with_payment
):
    summary = get_financial_summary(
        client,
        admin_headers,
        project_with_payment["project_id"],
    )

    assert money(summary["total_labour_cost"]) == 2000
    assert money(summary["total_labour_paid"]) == 1500
    assert money(summary["total_labour_pending"]) == 500


def test_financial_summary_contract_value(
    client, admin_headers, generated_contract
):
    summary = get_financial_summary(
        client,
        admin_headers,
        generated_contract["project_id"],
    )

    assert money(summary["total_contract_value"]) == money(
        generated_contract["contract_value"]
    )


def test_financial_summary_invalid_project(
    client, admin_headers
):
    response = client.get(
        "/projects/2147483647/financial-summary",
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


def test_unauthenticated_financial_summary(
    client, created_project
):
    response = client.get(
        f"/projects/{created_project['id']}/financial-summary"
    )

    assert response.status_code == 401, response.text


@pytest.mark.parametrize(
    "endpoint",
    [
        "/dashboard/summary",
        "/dashboard/project-status",
        "/dashboard/tender-analytics",
        "/dashboard/expense-analytics",
    ],
)
def test_unauthenticated_dashboard(client, endpoint):
    response = client.get(endpoint)

    assert response.status_code == 401, response.text