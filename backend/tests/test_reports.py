# TODO: Implement this module.
import pytest
from decimal import Decimal
from datetime import date

from test_projects import (
    admin_headers,
    project_data,
    created_project,
)


def get_report(client, admin_headers, project_id):
    response = client.get(
        f"/dashboard/project-report/{project_id}",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    return response.json()


def add_expense(
    client, admin_headers, project_id,
    amount, category="Materials"
):
    response = client.post(
        "/expenses",
        json={
            "project_id": project_id,
            "category": category,
            "description": "Financial report test",
            "amount": amount,
            "expense_date": date.today().isoformat(),
            "payment_status": "Paid",
        },
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture
def financial_data(client, admin_headers, created_project):
    project_id = created_project["id"]

    add_expense(
        client, admin_headers, project_id, 50000
    )

    add_expense(
        client, admin_headers, project_id,
        25000, "Transport"
    )

    response = client.post(
        "/boq",
        json={
            "project_id": project_id,
            "item_name": "Cement",
            "unit": "Bags",
            "quantity": 100,
            "unit_price": 350,
        },
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    return created_project


def test_empty_project_report(
    client, admin_headers, created_project
):
    report = get_report(
        client, admin_headers, created_project["id"]
    )

    finance = report["financial_summary"]

    assert Decimal(str(finance["total_expenses"])) == 0
    assert Decimal(str(finance["total_boq_estimate"])) == 0
    assert Decimal(str(finance["total_labour_cost"])) == 0
    assert Decimal(str(finance["total_project_cost"])) == 0

    assert finance["budget_status"] == "Within Budget"


def test_report_project_details(
    client, admin_headers, created_project
):
    report = get_report(
        client, admin_headers, created_project["id"]
    )

    assert report["project_id"] == created_project["id"]
    assert report["project_name"] == created_project["name"]
    assert report["location"] == created_project["location"]
    assert report["status"] == created_project["status"]


def test_report_estimated_budget(
    client, admin_headers, created_project
):
    report = get_report(
        client, admin_headers, created_project["id"]
    )

    finance = report["financial_summary"]

    assert Decimal(
        str(finance["estimated_budget"])
    ) == Decimal(str(created_project["estimated_budget"]))


def test_report_total_expenses(
    client, admin_headers, financial_data
):
    report = get_report(
        client, admin_headers, financial_data["id"]
    )

    assert Decimal(
        str(report["financial_summary"]["total_expenses"])
    ) == 75000


def test_report_boq_estimate(
    client, admin_headers, financial_data
):
    report = get_report(
        client, admin_headers, financial_data["id"]
    )

    assert Decimal(
        str(report["financial_summary"]["total_boq_estimate"])
    ) == 35000


def test_report_total_project_cost(
    client, admin_headers, financial_data
):
    report = get_report(
        client, admin_headers, financial_data["id"]
    )

    assert Decimal(
        str(report["financial_summary"]["total_project_cost"])
    ) == 75000


def test_report_remaining_budget(
    client, admin_headers, financial_data
):
    report = get_report(
        client, admin_headers, financial_data["id"]
    )

    assert Decimal(
        str(report["financial_summary"]["remaining_budget"])
    ) == 925000


def test_report_budget_utilization(
    client, admin_headers, financial_data
):
    report = get_report(
        client, admin_headers, financial_data["id"]
    )

    assert Decimal(
        str(
            report["financial_summary"]
            ["budget_utilization_percentage"]
        )
    ) == Decimal("7.50")


@pytest.mark.parametrize(
    "amount, expected_status",
    [
        (500000, "Within Budget"),
        (799999, "Within Budget"),
        (800000, "Approaching Budget Limit"),
        (900000, "Approaching Budget Limit"),
        (1000000, "Budget Exhausted"),
        (1200000, "Over Budget"),
    ],
)
def test_budget_status(
    client, admin_headers, created_project,
    amount, expected_status
):
    project_id = created_project["id"]

    add_expense(
        client, admin_headers, project_id, amount
    )

    report = get_report(
        client, admin_headers, project_id
    )

    assert (
        report["financial_summary"]["budget_status"]
        == expected_status
    )


def test_negative_remaining_budget(
    client, admin_headers, created_project
):
    project_id = created_project["id"]

    add_expense(
        client, admin_headers, project_id, 1200000
    )

    report = get_report(
        client, admin_headers, project_id
    )

    assert Decimal(
        str(report["financial_summary"]["remaining_budget"])
    ) == -200000


def test_report_project_isolation(
    client, admin_headers, created_project, project_data
):
    add_expense(
        client, admin_headers,
        created_project["id"], 50000
    )

    project_data["name"] += " Second"

    response = client.post(
        "/projects/",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    second_project = response.json()

    add_expense(
        client, admin_headers,
        second_project["id"], 90000
    )

    report = get_report(
        client, admin_headers, created_project["id"]
    )

    assert Decimal(
        str(report["financial_summary"]["total_expenses"])
    ) == 50000


def test_nonexistent_project_report(
    client, admin_headers
):
    response = client.get(
        "/dashboard/project-report/2147483647",
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


def test_expense_category_analytics(
    client, admin_headers, financial_data
):
    response = client.get(
        "/dashboard/expense-analytics",
        params={"project_id": financial_data["id"]},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    categories = {
        item["category"]: Decimal(str(item["total_amount"]))
        for item in response.json()
    }

    assert categories["Materials"] == 50000
    assert categories["Transport"] == 25000


def test_expense_analytics_aggregation(
    client, admin_headers, created_project
):
    project_id = created_project["id"]

    add_expense(
        client, admin_headers, project_id, 10000
    )

    add_expense(
        client, admin_headers, project_id, 15000
    )

    response = client.get(
        "/dashboard/expense-analytics",
        params={"project_id": project_id},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    categories = {
        item["category"]: Decimal(str(item["total_amount"]))
        for item in response.json()
    }

    assert categories["Materials"] == 25000


def test_empty_expense_analytics(
    client, admin_headers, created_project
):
    response = client.get(
        "/dashboard/expense-analytics",
        params={"project_id": created_project["id"]},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json() == []


def test_invalid_project_expense_analytics(
    client, admin_headers
):
    response = client.get(
        "/dashboard/expense-analytics",
        params={"project_id": 2147483647},
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


def test_unauthenticated_project_report(
    client, created_project
):
    response = client.get(
        f"/dashboard/project-report/{created_project['id']}"
    )

    assert response.status_code == 401, response.text


def test_unauthenticated_expense_analytics(client):
    response = client.get(
        "/dashboard/expense-analytics"
    )

    assert response.status_code == 401, response.text