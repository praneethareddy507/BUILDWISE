import { test, expect } from "@playwright/test";

test("Login page loads successfully", async ({ page }) => {
  await page.goto("/login");

  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect(page.locator('input[type="password"]')).toBeVisible();
  await expect(page.locator('button[type="submit"]')).toBeVisible();
});

test("Registration page loads successfully", async ({ page }) => {
  await page.goto("/register");

  await expect(page.locator('input[type="email"]')).toBeVisible();
  await expect(page.locator('input[type="password"]').first()).toBeVisible();
  await expect(page.locator('button[type="submit"]')).toBeVisible();
});

const protectedRoutes = [
  "/dashboard",
  "/projects",
  "/labourers",
  "/attendance",
  "/payments",
  "/contractors",
  "/tenders",
  "/tender-applications",
  "/contracts",
  "/boq",
  "/expenses",
  "/reports",
  "/users",
];

for (const route of protectedRoutes) {
  test(`Unauthorized access blocked: ${route}`, async ({ page }) => {
    await page.goto(route);

    await expect(page).toHaveURL(/\/login$/);
  });
}

test("Invalid login displays error message", async ({ page }) => {
  await page.route("**/auth/login", async (route) => {
    await route.fulfill({
      status: 401,
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
      json: {
        detail: "Invalid credentials",
      },
    });
  });

  await page.goto("/login");

  await page.locator('input[type="email"]').fill("test@example.com");

  await page.locator('input[type="password"]').fill("WrongPassword123");

  await page.locator('button[type="submit"]').click();

  await expect(page.getByText("Invalid credentials")).toBeVisible();
});
const adminUser = {
  id: 1,
  full_name: "Test Admin",
  email: "admin@example.com",
  role: "Admin",
  role_id: 1,
  is_active: true,
};

async function mockAdminAPI(page) {
  await page.route(
    "http://127.0.0.1:8000/**",
    async (route) => {
      const request = route.request();
      const path = new URL(request.url())
        .pathname.replace(/\/$/, "");

      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods":
          "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      };

      if (request.method() === "OPTIONS") {
        return route.fulfill({
          status: 204,
          headers,
        });
      }

      let data = [];
      let status = 200;

      if (path === "/auth/login") {
        data = {
          access_token: "mock-admin-token",
          token_type: "bearer",
          user: adminUser,
        };
      } else if (path === "/auth/me") {
        data = adminUser;
      } else if (path === "/dashboard/summary") {
        data = {
          projects: {
            total: 0,
            active: 0,
            completed: 0,
            planning: 0,
          },
          labour: {
            total_labourers: 0,
            active_labourers: 0,
            present_today: 0,
            absent_today: 0,
            half_day_today: 0,
          },
          contractors: { total: 0 },
          tenders: { total: 0, open: 0, awarded: 0 },
          contracts: { total: 0, active: 0 },
          financial_summary: {
            total_budget: 0,
            total_expenses: 0,
            total_boq_estimate: 0,
            total_labour_cost: 0,
            total_labour_paid: 0,
            total_labour_pending: 0,
            total_contract_value: 0,
            total_project_cost: 0,
            remaining_budget: 0,
          },
        };
      } else if (path === "/users/roles") {
        data = [{ id: 1, name: "Admin" }];
      } else if (path === "/users") {
        data = [adminUser];
      } else if (
        ![
          "/projects",
          "/labourers",
          "/attendance",
          "/payments",
          "/contractors",
          "/tenders",
          "/tender-applications",
          "/contracts",
          "/boq",
          "/expenses",
          "/dashboard/project-status",
          "/dashboard/tender-analytics",
          "/dashboard/expense-analytics",
        ].includes(path)
      ) {
        status = 501;
        data = { detail: `Unmocked endpoint: ${path}` };
      }

      await route.fulfill({
        status,
        headers,
        json: data,
      });
    }
  );
}

async function loginAsAdmin(page) {
  await mockAdminAPI(page);

  await page.goto("/login");

  await page.locator('input[type="email"]')
    .fill(adminUser.email);

  await page.locator('input[type="password"]')
    .fill("TestPassword123");

  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/\/dashboard$/);
}

test("Successful admin login", async ({ page }) => {
  await loginAsAdmin(page);

  await expect(
    page.getByRole("heading", {
      name: "Dashboard Overview",
      exact: true,
    })
  ).toBeVisible();

  const token = await page.evaluate(() =>
    sessionStorage.getItem("access_token")
  );

  expect(token).toBe("mock-admin-token");
});

test("Admin logout clears session", async ({ page }) => {
  await loginAsAdmin(page);

  await page.getByRole("button", {
    name: "Logout",
    exact: true,
  }).click();

  await expect(page).toHaveURL(/\/login$/);

  const token = await page.evaluate(() =>
    sessionStorage.getItem("access_token")
  );

  expect(token).toBeNull();
});

const adminPages = [
  ["Dashboard", "/dashboard", "Dashboard Overview"],
  ["Projects", "/projects", "Projects"],
  ["Labourers", "/labourers", "Labour Management"],
  ["Attendance", "/attendance", "Attendance Management"],
  ["Payments", "/payments", "Labour Payments"],
  ["Contractors", "/contractors", "Contractors"],
  ["Tenders", "/tenders", "Tender Management"],
  ["Tender Applications", "/tender-applications", "Tender Applications"],
  ["Contracts", "/contracts", "Contract Management"],
  ["BOQ", "/boq", "Bill of Quantities"],
  ["Expenses", "/expenses", "Expense Management"],
  ["Reports", "/reports", "Financial Reports"],
  ["User Management", "/users", "User Management"],
];

for (const [name, path, heading] of adminPages) {
  test(`Admin can open ${name}`, async ({ page }) => {
    const errors = [];

    page.on("pageerror", (error) => {
      errors.push(error.message);
    });

    await loginAsAdmin(page);

    await page.getByRole("navigation")
      .getByRole("link", {
        name,
        exact: true,
      }).click();

    await expect(page).toHaveURL(
      new RegExp(`${path}$`)
    );

    await expect(
      page.getByRole("heading", {
        name: heading,
        exact: true,
      })
    ).toBeVisible();

    await expect(
      page.getByText(/Something went wrong|Unable to load/i)
    ).toHaveCount(0);

    expect(errors).toEqual([]);
  });
}

test("Session persists after refresh", async ({ page }) => {
  await loginAsAdmin(page);

  await page.reload();

  await expect(page).toHaveURL(/\/dashboard$/);

  await expect(
    page.getByRole("heading", {
      name: "Dashboard Overview",
      exact: true,
    })
  ).toBeVisible();
});
async function mockProjectsAPI(page, failCreate = false) {
  let projects = [];
  let nextId = 1;

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/projects\/?(?:\d+)?(?:\?.*)?$/,
    async (route) => {
      const request = route.request();
      const method = request.method();
      const url = new URL(request.url());

      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods":
          "GET, POST, PUT, DELETE, OPTIONS",
      };

      const respond = (data, status = 200) =>
        route.fulfill({ status, headers, json: data });

      if (method === "OPTIONS") {
        return route.fulfill({ status: 204, headers });
      }

      if (method === "GET") {
        const search = (
          url.searchParams.get("search") || ""
        ).toLowerCase();

        const status = url.searchParams.get("status");

        return respond(
          projects.filter(
            (project) =>
              (!status || project.status === status) &&
              (
                project.name.toLowerCase().includes(search) ||
                project.location.toLowerCase().includes(search)
              )
          )
        );
      }

      if (method === "POST") {
        if (failCreate) {
          return respond(
            { detail: "Unable to create project." },
            400
          );
        }

        const project = {
          ...request.postDataJSON(),
          id: nextId++,
        };

        projects.push(project);

        return respond(project, 201);
      }

      const id = Number(
        url.pathname.split("/").filter(Boolean).pop()
      );

      if (method === "PUT") {
        const project = {
          ...request.postDataJSON(),
          id,
        };

        projects = projects.map((item) =>
          item.id === id ? project : item
        );

        return respond(project);
      }

      if (method === "DELETE") {
        projects = projects.filter(
          (project) => project.id !== id
        );

        return route.fulfill({
          status: 204,
          headers,
        });
      }

      return respond({ detail: "Unsupported method" }, 405);
    }
  );
}

async function openProjects(page, failCreate = false) {
  await loginAsAdmin(page);
  await mockProjectsAPI(page, failCreate);

  await page.getByRole("navigation")
    .getByRole("link", {
      name: "Projects",
      exact: true,
    }).click();

  await expect(
    page.getByRole("heading", {
      name: "No projects found",
    })
  ).toBeVisible();
}

async function fillProjectForm(page) {
  await page.getByRole("button", {
    name: "New Project",
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="name"]')
    .fill("Test Construction Project");

  await form.locator('[name="description"]')
    .fill("Automated testing project");

  await form.locator('[name="location"]')
    .fill("Hyderabad");

  await form.locator('[name="start_date"]')
    .fill("2027-01-01");

  await form.locator('[name="end_date"]')
    .fill("2027-12-31");

  await form.locator('[name="estimated_budget"]')
    .fill("5000000");

  await form.locator('[name="status"]')
    .selectOption("Active");
}

async function createTestProject(page) {
  await fillProjectForm(page);

  await page.getByRole("dialog")
    .getByRole("button", {
      name: "Create Project",
      exact: true,
    }).click();

  await expect(
    page.getByText("Project created successfully.")
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "Test Construction Project",
    })
  ).toBeVisible();
}

test("Project creation form opens", async ({ page }) => {
  await openProjects(page);

  await page.getByRole("button", {
    name: "New Project",
  }).click();

  await expect(page.getByRole("dialog")).toBeVisible();

  await expect(
    page.getByLabel("Project Name")
  ).toBeVisible();
});

test("Admin can create project", async ({ page }) => {
  await openProjects(page);

  const requestPromise = page.waitForRequest(
    (request) =>
      request.method() === "POST" &&
      new URL(request.url()).pathname
        .replace(/\/$/, "") === "/projects"
  );

  await createTestProject(page);

  const request = await requestPromise;
  const data = request.postDataJSON();

  expect(data.name).toBe("Test Construction Project");
  expect(data.location).toBe("Hyderabad");
  expect(Number(data.estimated_budget)).toBe(5000000);
  expect(data.status).toBe("Active");
});

test("Admin can edit project", async ({ page }) => {
  await openProjects(page);
  await createTestProject(page);

  await page.getByRole("button", {
    name: "Edit",
    exact: true,
  }).click();

  await page.getByRole("dialog")
    .locator('[name="name"]')
    .fill("Updated Construction Project");

  await page.getByRole("button", {
    name: "Update Project",
  }).click();

  await expect(
    page.getByText("Project updated successfully.")
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "Updated Construction Project",
    })
  ).toBeVisible();
});

test("Admin can delete project", async ({ page }) => {
  await openProjects(page);
  await createTestProject(page);

  page.once("dialog", (dialog) => dialog.accept());

  await page.getByRole("button", {
    name: "Delete",
    exact: true,
  }).click();

  await expect(
    page.getByText("Project deleted successfully.")
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "No projects found",
    })
  ).toBeVisible();
});

test("Project search works", async ({ page }) => {
  await openProjects(page);
  await createTestProject(page);

  await page.getByRole("searchbox", {
    name: "Search projects",
  }).fill("Unknown Project");

  await expect(
    page.getByRole("heading", {
      name: "No projects found",
    })
  ).toBeVisible();
});

test("Project status filter works", async ({ page }) => {
  await openProjects(page);
  await createTestProject(page);

  await page.getByLabel("Filter by project status")
    .selectOption("Completed");

  await expect(
    page.getByRole("heading", {
      name: "No projects found",
    })
  ).toBeVisible();
});

test("Project creation API error is displayed", async ({ page }) => {
  await openProjects(page, true);
  await fillProjectForm(page);

  await page.getByRole("dialog")
    .getByRole("button", {
      name: "Create Project",
      exact: true,
    }).click();

  await expect(
    page.getByText("Unable to create project.", {
      exact: true,
    })
  ).toBeVisible();

  await expect(page.getByRole("dialog")).toBeVisible();
});

test("Invalid project budget is rejected", async ({ page }) => {
  await openProjects(page);
  await fillProjectForm(page);

  const budget = page.getByRole("dialog")
    .locator('[name="estimated_budget"]');

  await budget.fill("-500");

  await page.getByRole("dialog")
    .getByRole("button", {
      name: "Create Project",
      exact: true,
    }).click();

  const valid = await budget.evaluate(
    (element) => element.validity.valid
  );

  expect(valid).toBe(false);

  await expect(page.getByRole("dialog")).toBeVisible();
});

const testWorker = {
  id: 1,
  full_name: "Test Worker",
  phone: "9876543210",
  skill: "Mason",
  daily_wage: 800,
  project_id: 1,
  is_active: true,
};

const testProject = {
  id: 1,
  name: "Test Construction Project",
  location: "Hyderabad",
  status: "Active",
  estimated_budget: 5000000,
};

async function mockLabourAPI(page, duplicate = false) {
  let workers = [testWorker];
  let attendance = [];
  let payments = [];

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/(projects|labourers|attendance|payments|wages)(\/|\?|$)/,
    async (route) => {
      const request = route.request();
      const method = request.method();
      const path = new URL(request.url())
        .pathname.replace(/\/$/, "");

      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods":
          "GET, POST, PATCH, OPTIONS",
      };

      const respond = (data, status = 200) =>
        route.fulfill({ status, headers, json: data });

      if (method === "OPTIONS") {
        return route.fulfill({ status: 204, headers });
      }

      if (path === "/projects") {
        return respond([testProject]);
      }

      if (path === "/labourers") {
        if (method === "POST") {
          const worker = {
            ...request.postDataJSON(),
            id: workers.length + 1,
            is_active: true,
          };

          workers.push(worker);

          return respond(worker, 201);
        }

        return respond(workers);
      }

      if (path === "/attendance") {
        if (method === "POST") {
          const data = request.postDataJSON();

          if (
            duplicate ||
            attendance.some(
              (item) =>
                item.labourer_id === data.labourer_id &&
                item.attendance_date === data.attendance_date
            )
          ) {
            return respond(
              { detail: "Attendance already exists." },
              400
            );
          }

          const record = {
            ...data,
            id: attendance.length + 1,
          };

          attendance.push(record);

          return respond(record, 201);
        }

        return respond(attendance);
      }

      if (path === "/wages/calculate") {
        const data = request.postDataJSON();

        return respond({
          ...data,
          labourer_name: testWorker.full_name,
          project_id: 1,
          daily_wage: 800,
          total_attendance_records: 4,
          present_days: 2,
          half_days: 1,
          absent_days: 1,
          full_day_amount: 1600,
          half_day_amount: 400,
          total_wages: 2000,
        });
      }

      if (path === "/payments/generate") {
        const data = request.postDataJSON();
        const paid = Number(data.paid_amount);

        const payment = {
          id: payments.length + 1,
          labourer_id: data.labourer_id,
          project_id: 1,
          payment_date: "2026-12-01",
          period_start: data.start_date,
          period_end: data.end_date,
          total_amount: 2000,
          paid_amount: paid,
          pending_amount: 2000 - paid,
          status:
            paid === 2000
              ? "Paid"
              : paid === 0
              ? "Pending"
              : "Partial",
          payment_method: data.payment_method,
          remarks: data.remarks,
        };

        payments.push(payment);

        return respond(payment, 201);
      }

      if (path === "/payments") {
        return respond(payments);
      }

      return respond(
        { detail: "Unmocked endpoint: " + path },
        501
      );
    }
  );
}

async function openLabourPage(page, name, duplicate = false) {
  await loginAsAdmin(page);
  await mockLabourAPI(page, duplicate);

  await page.getByRole("navigation")
    .getByRole("link", {
      name,
      exact: true,
    }).click();
}

test("Labourer records are displayed", async ({ page }) => {
  await openLabourPage(page, "Labourers");

  await expect(
    page.getByText("Test Worker", { exact: true })
  ).toBeVisible();
});

test("Admin can register labourer", async ({ page }) => {
  await openLabourPage(page, "Labourers");

  await page.getByRole("button", {
    name: "Add Labourer",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="full_name"]')
    .fill("New Test Worker");

  await form.locator('[name="phone"]')
    .fill("9876543211");

  await form.locator('[name="skill"]')
    .fill("Carpenter");

  await form.locator('[name="daily_wage"]')
    .fill("900");

  await form.locator('[name="project_id"]')
    .selectOption("1");

  await form.locator('button[type="submit"]').click();

  await expect(
    page.getByText("Labourer registered successfully.")
  ).toBeVisible();

  await expect(
    page.getByText("New Test Worker", { exact: true })
  ).toBeVisible();
});

async function fillAttendanceForm(page) {
  await page.getByRole("button", {
    name: "Mark Attendance",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="labourer_id"]')
    .selectOption("1");

  await form.getByRole("button", {
    name: "Present",
    exact: true,
  }).click();

  await form.locator('[name="remarks"]')
    .fill("Automated attendance test");

  await form.getByRole("button", {
    name: "Save Attendance",
  }).click();
}

test("Admin can mark attendance", async ({ page }) => {
  await openLabourPage(page, "Attendance");

  await fillAttendanceForm(page);

  await expect(
    page.getByText("Attendance marked successfully.")
  ).toBeVisible();
});

test("Duplicate attendance error is displayed", async ({ page }) => {
  await openLabourPage(page, "Attendance", true);

  await fillAttendanceForm(page);

  await expect(
    page.getByRole("alert")
      .filter({ hasText: "Attendance already exists." })
  ).toBeVisible();
});

async function calculateTestWages(page) {
  await openLabourPage(page, "Payments");

  await page.locator("#wage-worker")
    .selectOption("1");

  await page.locator("#wage-start")
    .fill("2026-11-25");

  await page.locator("#wage-end")
    .fill("2026-11-28");

  await page.getByRole("button", {
    name: "Calculate Wages",
    exact: true,
  }).click();

  await expect(
    page.getByRole("heading", {
      name: "Wage Breakdown",
    })
  ).toBeVisible();
}

test("Wage calculation result is displayed", async ({ page }) => {
  await calculateTestWages(page);

  await expect(
    page.getByText("Total Calculated Wages")
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: /2,000/,
    })
  ).toBeVisible();
});

test("Admin can generate partial payment", async ({ page }) => {
  await calculateTestWages(page);

  await page.locator("#initial-payment")
    .fill("1500");

  await page.locator("#wage-method")
    .selectOption("Cash");

  const requestPromise = page.waitForRequest(
    (request) =>
      request.method() === "POST" &&
      request.url().endsWith("/payments/generate")
  );

  page.once("dialog", (dialog) => dialog.accept());

  await page.getByRole("button", {
    name: "Generate Payment",
    exact: true,
  }).click();

  await expect(
    page.getByText("Payment generated successfully.")
  ).toBeVisible();

  const request = await requestPromise;

  expect(
    Number(request.postDataJSON().paid_amount)
  ).toBe(1500);
});

test("Payment exceeding total wages is rejected", async ({ page }) => {
  await calculateTestWages(page);

  const amount = page.locator("#initial-payment");

  await amount.fill("2500");

  expect(
    await amount.evaluate((element) => element.validity.valid)
  ).toBe(false);
});

test("Negative payment amount is rejected", async ({ page }) => {
  await calculateTestWages(page);

  const amount = page.locator("#initial-payment");

  await amount.fill("-100");

  expect(
    await amount.evaluate((element) => element.validity.valid)
  ).toBe(false);
});

const constructionProject = {
  id: 1,
  name: "Highway Construction",
  location: "Hyderabad",
  status: "Active",
  estimated_budget: 5000000,
};

const constructionContractor = {
  id: 1,
  company_name: "ABC Construction",
  contact_person: "Test Manager",
  email: "abc@example.com",
  phone: "9876543210",
  address: "Hyderabad",
  specialization: "Civil Construction",
  is_active: true,
};

const constructionTender = {
  id: 1,
  project_id: 1,
  title: "Highway Development Tender",
  description: "Highway construction work",
  estimated_cost: 1500000,
  submission_deadline: "2099-12-31",
  status: "Open",
};

const constructionApplication = {
  id: 1,
  tender_id: 1,
  contractor_id: 1,
  quoted_amount: 1400000,
  proposal: "Complete highway construction",
  status: "Submitted",
  submitted_at: "2026-12-01",
};

async function mockConstructionAPI(page, approved = false) {
  let contractors = [{ ...constructionContractor }];

  let tenders = [
    {
      ...constructionTender,
      status: approved ? "Awarded" : "Open",
    },
  ];

  let applications = [
    {
      ...constructionApplication,
      status: approved ? "Approved" : "Submitted",
    },
  ];

  let contracts = [];

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/(projects|contractors|tenders|tender-applications|contracts)(\/|\?|$)/,
    async (route) => {
      const request = route.request();
      const method = request.method();

      const path = new URL(request.url())
        .pathname.replace(/\/$/, "");

      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods":
          "GET, POST, PATCH, OPTIONS",
      };

      const respond = (data, status = 200) =>
        route.fulfill({ status, headers, json: data });

      if (method === "OPTIONS") {
        return route.fulfill({
          status: 204,
          headers,
        });
      }

      if (path === "/projects") {
        return respond([constructionProject]);
      }

      if (path === "/contractors") {
        if (method === "POST") {
          const contractor = {
            ...request.postDataJSON(),
            id: contractors.length + 1,
            is_active: true,
          };

          contractors.push(contractor);

          return respond(contractor, 201);
        }

        return respond(contractors);
      }

      if (path === "/tenders") {
        if (method === "POST") {
          const tender = {
            ...request.postDataJSON(),
            id: tenders.length + 1,
            status: "Open",
          };

          tenders.push(tender);

          return respond(tender, 201);
        }

        return respond(tenders);
      }

      if (path === "/tender-applications") {
        if (method === "POST") {
          const application = {
            ...request.postDataJSON(),
            id: applications.length + 1,
            status: "Submitted",
            submitted_at: "2026-12-10",
          };

          applications.push(application);

          return respond(application, 201);
        }

        return respond(applications);
      }

      if (
        path.startsWith("/tender-applications/") &&
        path.endsWith("/decision") &&
        method === "PATCH"
      ) {
        const id = Number(path.split("/")[2]);
        const data = request.postDataJSON();

        const application = applications.find(
          (item) => item.id === id
        );

        if (!application) {
          return respond(
            { detail: "Application not found." },
            404
          );
        }

        application.status = data.status;

        if (data.status === "Approved") {
          tenders = tenders.map((tender) =>
            tender.id === application.tender_id
              ? { ...tender, status: "Awarded" }
              : tender
          );

          applications = applications.map((item) =>
            item.id !== id &&
            item.tender_id === application.tender_id &&
            item.status === "Submitted"
              ? { ...item, status: "Rejected" }
              : item
          );
        }

        return respond(application);
      }

      if (
        path === "/contracts/generate" &&
        method === "POST"
      ) {
        const data = request.postDataJSON();

        const application = applications.find(
          (item) => item.id === Number(data.application_id)
        );

        if (!application || application.status !== "Approved") {
          return respond(
            { detail: "Application is not approved." },
            400
          );
        }

        const contract = {
          id: contracts.length + 1,
          contract_number: "BW-CON-001",
          project_id: 1,
          contractor_id: application.contractor_id,
          tender_id: application.tender_id,
          contract_value: application.quoted_amount,
          start_date: data.start_date,
          end_date: data.end_date,
          terms: data.terms,
          status: "Active",
        };

        contracts.push(contract);

        return respond(contract, 201);
      }

      if (path === "/contracts") {
        return respond(contracts);
      }

      return respond(
        { detail: "Unmocked endpoint: " + path },
        501
      );
    }
  );
}

async function openConstructionPage(
  page,
  name,
  approved = false
) {
  await loginAsAdmin(page);

  await mockConstructionAPI(page, approved);

  await page.getByRole("navigation")
    .getByRole("link", {
      name,
      exact: true,
    }).click();
}

async function fillContractorForm(page) {
  await page.getByRole("button", {
    name: "Add Contractor",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="company_name"]')
    .fill("XYZ Builders");

  await form.locator('[name="contact_person"]')
    .fill("Test Contact");

  await form.locator('[name="email"]')
    .fill("xyz@example.com");

  await form.locator('[name="phone"]')
    .fill("9876543211");

  await form.locator('[name="specialization"]')
    .fill("Electrical Works");

  await form.locator('[name="address"]')
    .fill("Hyderabad");

  return form;
}

test("Construction contractor records are displayed", async ({ page }) => {
  await openConstructionPage(page, "Contractors");

  await expect(
    page.getByRole("heading", {
      name: "ABC Construction",
      exact: true,
    })
  ).toBeVisible();
});

test("Construction admin can register contractor", async ({ page }) => {
  await openConstructionPage(page, "Contractors");

  const form = await fillContractorForm(page);

  await form.getByRole("button", {
    name: "Add Contractor",
    exact: true,
  }).click();

  await expect(
    page.getByText("Contractor registered successfully.")
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "XYZ Builders",
      exact: true,
    })
  ).toBeVisible();
});

test("Construction contractor search works", async ({ page }) => {
  await openConstructionPage(page, "Contractors");

  await expect(
    page.getByRole("heading", {
      name: "ABC Construction",
    })
  ).toBeVisible();

  await page.getByLabel("Search contractors")
    .fill("Unknown Contractor");

  await expect(
    page.getByRole("heading", {
      name: "ABC Construction",
    })
  ).toHaveCount(0);
});

test("Construction contractor status filter works", async ({ page }) => {
  await openConstructionPage(page, "Contractors");

  await expect(
    page.getByRole("heading", {
      name: "ABC Construction",
    })
  ).toBeVisible();

  await page.getByLabel("Filter contractor status")
    .selectOption("false");

  await expect(
    page.getByRole("heading", {
      name: "ABC Construction",
    })
  ).toHaveCount(0);
});

async function fillTenderForm(page) {
  await page.getByRole("button", {
    name: "Create Tender",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="project_id"]')
    .selectOption("1");

  await form.locator('[name="title"]')
    .fill("New Road Construction Tender");

  await form.locator('[name="description"]')
    .fill("Road development and construction work");

  await form.locator('[name="estimated_cost"]')
    .fill("2000000");

  await form.locator('[name="submission_deadline"]')
    .fill("2099-12-31");

  return form;
}

test("Construction admin can create tender", async ({ page }) => {
  await openConstructionPage(page, "Tenders");

  const form = await fillTenderForm(page);

  await form.getByRole("button", {
    name: "Create Tender",
    exact: true,
  }).click();

  await expect(
    page.getByText("Tender created successfully.")
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "New Road Construction Tender",
      exact: true,
    })
  ).toBeVisible();
});

test("Construction invalid tender cost is rejected", async ({ page }) => {
  await openConstructionPage(page, "Tenders");

  const form = await fillTenderForm(page);

  const cost = form.locator('[name="estimated_cost"]');

  await cost.fill("-500");

  expect(
    await cost.evaluate(
      (element) => element.validity.valid
    )
  ).toBe(false);
});

test("Construction tender status filter works", async ({ page }) => {
  await openConstructionPage(page, "Tenders");

  await expect(
    page.getByRole("heading", {
      name: "Highway Development Tender",
      exact: true,
    })
  ).toBeVisible();

  await page.getByLabel("Filter tender status")
    .selectOption("Awarded");

  await expect(
    page.getByRole("heading", {
      name: "Highway Development Tender",
      exact: true,
    })
  ).toHaveCount(0);
});

test("Construction admin can submit tender application", async ({ page }) => {
  await openConstructionPage(page, "Tender Applications");

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/tender-applications\/?(?:\?.*)?$/,
    async (route) => {
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods":
          "GET, POST, OPTIONS",
      };

      if (route.request().method() === "OPTIONS") {
        return route.fulfill({
          status: 204,
          headers,
        });
      }

      if (route.request().method() === "GET") {
        return route.fulfill({
          status: 200,
          headers,
          json: [],
        });
      }

      const data = route.request().postDataJSON();

      return route.fulfill({
        status: 201,
        headers,
        json: {
          ...data,
          id: 2,
          status: "Submitted",
          submitted_at: "2026-12-10",
        },
      });
    }
  );

  await page.reload();

  await page.getByRole("button", {
    name: "Add Application",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="tender_id"]')
    .selectOption("1");

  await form.locator('[name="contractor_id"]')
    .selectOption("1");

  await form.locator('[name="quoted_amount"]')
    .fill("1350000");

  await form.locator('[name="proposal"]')
    .fill("Complete project within the agreed timeline.");

  const requestPromise = page.waitForRequest(
    (request) =>
      request.method() === "POST" &&
      new URL(request.url()).pathname
        .replace(/\/$/, "") === "/tender-applications"
  );

  await form.getByRole("button", {
    name: "Submit Application",
    exact: true,
  }).click();

  await expect(
    page.getByText(
      "Tender application submitted successfully."
    )
  ).toBeVisible();

  const request = await requestPromise;

  expect(
    Number(request.postDataJSON().quoted_amount)
  ).toBe(1350000);
});

test("Construction admin can approve tender application", async ({ page }) => {
  await openConstructionPage(page, "Tender Applications");

  page.once("dialog", (dialog) => dialog.accept());

  await page.getByRole("button", {
    name: "Approve",
    exact: true,
  }).click();

  await expect(
    page.getByText(
      "Application approved and tender awarded successfully."
    )
  ).toBeVisible();
});

test("Construction admin can reject tender application", async ({ page }) => {
  await openConstructionPage(page, "Tender Applications");

  page.once("dialog", (dialog) => dialog.accept());

  await page.getByRole("button", {
    name: "Reject",
    exact: true,
  }).click();

  await expect(
    page.getByText("Application rejected successfully.")
  ).toBeVisible();
});

test("Construction admin can generate approved contract", async ({ page }) => {
  await openConstructionPage(page, "Contracts", true);

  await page.getByRole("button", {
    name: "Generate Contract",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="application_id"]')
    .selectOption("1");

  await form.locator('[name="start_date"]')
    .fill("2027-01-01");

  await form.locator('[name="end_date"]')
    .fill("2027-12-31");

  await form.locator('[name="terms"]')
    .fill("Complete construction within the contract period.");

  page.once("dialog", (dialog) => dialog.accept());

  await form.getByRole("button", {
    name: "Generate Contract",
    exact: true,
  }).click();

  await expect(
    page.getByText(
      "Contract BW-CON-001 generated successfully."
    )
  ).toBeVisible();

  await expect(
    page.getByRole("heading", {
      name: "BW-CON-001",
      exact: true,
    })
  ).toBeVisible();
});

const financeProject = {
  id: 1,
  name: "Test Building Project",
  location: "Hyderabad",
  estimated_budget: 5000000,
  status: "Active",
};

const financeBOQ = {
  id: 1,
  project_id: 1,
  item_name: "Cement",
  description: "Construction cement",
  unit: "Bags",
  quantity: 100,
  unit_price: 400,
  total_cost: 40000,
};

const financeExpense = {
  id: 1,
  project_id: 1,
  category: "Materials",
  description: "Cement purchase",
  vendor_name: "ABC Suppliers",
  amount: 40000,
  expense_date: "2026-12-01",
  payment_status: "Paid",
};

const financePendingExpense = {
  id: 2,
  project_id: 1,
  category: "Transport",
  description: "Material transportation",
  vendor_name: "XYZ Transport",
  amount: 5000,
  expense_date: "2026-12-01",
  payment_status: "Pending",
};

async function mockFinanceAPI(page, failCreate = false) {
  let boqItems = [{ ...financeBOQ }];

  let expenses = [
    { ...financeExpense },
    { ...financePendingExpense },
  ];

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/(projects|boq|expenses)(\/|\?|$)/,
    async (route) => {
      const request = route.request();
      const method = request.method();

      const path = new URL(request.url())
        .pathname.replace(/\/$/, "");

      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods":
          "GET, POST, OPTIONS",
      };

      const respond = (data, status = 200) =>
        route.fulfill({ status, headers, json: data });

      if (method === "OPTIONS") {
        return route.fulfill({
          status: 204,
          headers,
        });
      }

      if (path === "/projects") {
        return respond([financeProject]);
      }

      if (path === "/boq") {
        if (method === "POST") {
          if (failCreate) {
            return respond(
              { detail: "Unable to add BOQ item." },
              400
            );
          }

          const data = request.postDataJSON();

          const item = {
            ...data,
            id: boqItems.length + 1,
            total_cost:
              Number(data.quantity) *
              Number(data.unit_price),
          };

          boqItems.push(item);

          return respond(item, 201);
        }

        return respond(boqItems);
      }

      if (path === "/expenses") {
        if (method === "POST") {
          if (failCreate) {
            return respond(
              { detail: "Unable to add expense." },
              400
            );
          }

          const expense = {
            ...request.postDataJSON(),
            id: expenses.length + 1,
          };

          expenses.push(expense);

          return respond(expense, 201);
        }

        return respond(expenses);
      }

      return respond(
        { detail: "Unmocked endpoint: " + path },
        501
      );
    }
  );
}

async function openFinancePage(
  page,
  name,
  failCreate = false
) {
  await loginAsAdmin(page);

  await mockFinanceAPI(page, failCreate);

  await page.getByRole("navigation")
    .getByRole("link", {
      name,
      exact: true,
    }).click();
}

async function fillBOQTestForm(page) {
  await page.getByRole("button", {
    name: "Add BOQ Item",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="project_id"]')
    .selectOption("1");

  await form.locator('[name="item_name"]')
    .fill("Steel Rods");

  await form.locator('[name="description"]')
    .fill("Reinforcement steel rods");

  await form.locator('[name="unit"]')
    .fill("Kg");

  await form.locator('[name="quantity"]')
    .fill("200");

  await form.locator('[name="unit_price"]')
    .fill("60");

  return form;
}

test("Finance BOQ records are displayed", async ({ page }) => {
  await openFinancePage(page, "BOQ");

  await expect(
    page.getByText("Cement", { exact: true })
  ).toBeVisible();
});

test("Finance admin can add BOQ item", async ({ page }) => {
  await openFinancePage(page, "BOQ");

  const form = await fillBOQTestForm(page);

  const requestPromise = page.waitForRequest(
    (request) =>
      request.method() === "POST" &&
      new URL(request.url()).pathname
        .replace(/\/$/, "") === "/boq"
  );

  await form.getByRole("button", {
    name: "Add BOQ Item",
    exact: true,
  }).click();

  await expect(
    page.getByText("BOQ item added successfully.")
  ).toBeVisible();

  await expect(
    page.getByText("Steel Rods", { exact: true })
  ).toBeVisible();

  const request = await requestPromise;
  const data = request.postDataJSON();

  expect(data.item_name).toBe("Steel Rods");
  expect(Number(data.quantity)).toBe(200);
  expect(Number(data.unit_price)).toBe(60);
});

test("Finance BOQ total cost preview works", async ({ page }) => {
  await openFinancePage(page, "BOQ");

  const form = await fillBOQTestForm(page);

  await expect(
    form.getByRole("heading", {
      name: /12,000/,
    })
  ).toBeVisible();

  await form.locator('[name="quantity"]')
    .fill("300");

  await expect(
    form.getByRole("heading", {
      name: /18,000/,
    })
  ).toBeVisible();
});

test("Finance BOQ negative quantity is rejected", async ({ page }) => {
  await openFinancePage(page, "BOQ");

  const form = await fillBOQTestForm(page);

  const quantity = form.locator('[name="quantity"]');

  await quantity.fill("-10");

  expect(
    await quantity.evaluate(
      (element) => element.validity.valid
    )
  ).toBe(false);
});

test("Finance BOQ negative unit price is rejected", async ({ page }) => {
  await openFinancePage(page, "BOQ");

  const form = await fillBOQTestForm(page);

  const price = form.locator('[name="unit_price"]');

  await price.fill("-100");

  expect(
    await price.evaluate(
      (element) => element.validity.valid
    )
  ).toBe(false);
});

test("Finance BOQ search works", async ({ page }) => {
  await openFinancePage(page, "BOQ");

  await expect(
    page.getByText("Cement", { exact: true })
  ).toBeVisible();

  await page.getByLabel("Search BOQ items")
    .fill("Unknown Material");

  await expect(
    page.getByText("Cement", { exact: true })
  ).toHaveCount(0);
});

test("Finance BOQ API error is displayed", async ({ page }) => {
  await openFinancePage(page, "BOQ", true);

  const form = await fillBOQTestForm(page);

  await form.getByRole("button", {
    name: "Add BOQ Item",
    exact: true,
  }).click();

  await expect(
    page.getByText("Unable to add BOQ item.", {
      exact: true,
    })
  ).toBeVisible();

  await expect(form).toBeVisible();
});

async function fillExpenseTestForm(page) {
  await page.getByRole("button", {
    name: "Add Expense",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.locator('[name="project_id"]')
    .selectOption("1");

  await form.locator('[name="category"]')
    .selectOption("Equipment");

  await form.locator('[name="description"]')
    .fill("Equipment rental");

  await form.locator('[name="vendor_name"]')
    .fill("Test Equipment Supplier");

  await form.locator('[name="amount"]')
    .fill("15000");

  await form.locator('[name="expense_date"]')
    .fill("2026-12-01");

  await form.locator('[name="payment_status"]')
    .selectOption("Pending");

  return form;
}

test("Finance expense records are displayed", async ({ page }) => {
  await openFinancePage(page, "Expenses");

  await expect(
    page.getByText("Cement purchase", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText("Material transportation", {
      exact: true,
    })
  ).toBeVisible();
});

test("Finance admin can add expense", async ({ page }) => {
  await openFinancePage(page, "Expenses");

  const form = await fillExpenseTestForm(page);

  const requestPromise = page.waitForRequest(
    (request) =>
      request.method() === "POST" &&
      new URL(request.url()).pathname
        .replace(/\/$/, "") === "/expenses"
  );

  await form.getByRole("button", {
    name: "Add Expense",
    exact: true,
  }).click();

  await expect(
    page.getByText("Expense added successfully.")
  ).toBeVisible();

  await expect(
    page.getByText("Equipment rental", {
      exact: true,
    })
  ).toBeVisible();

  const request = await requestPromise;
  const data = request.postDataJSON();

  expect(Number(data.amount)).toBe(15000);
  expect(data.category).toBe("Equipment");
  expect(data.payment_status).toBe("Pending");
});

test("Finance negative expense amount is rejected", async ({ page }) => {
  await openFinancePage(page, "Expenses");

  const form = await fillExpenseTestForm(page);

  const amount = form.locator('[name="amount"]');

  await amount.fill("-500");

  expect(
    await amount.evaluate(
      (element) => element.validity.valid
    )
  ).toBe(false);
});

test("Finance future expense date is rejected", async ({ page }) => {
  await openFinancePage(page, "Expenses");

  const form = await fillExpenseTestForm(page);

  const date = form.locator('[name="expense_date"]');

  await date.fill("2099-12-31");

  expect(
    await date.evaluate(
      (element) => element.validity.valid
    )
  ).toBe(false);
});

test("Finance expense payment status filter works", async ({ page }) => {
  await openFinancePage(page, "Expenses");

  await expect(
    page.getByText("Cement purchase", {
      exact: true,
    })
  ).toBeVisible();

  await page.getByLabel("Filter payment status")
    .selectOption("Pending");

  await expect(
    page.getByText("Cement purchase", {
      exact: true,
    })
  ).toHaveCount(0);

  await expect(
    page.getByText("Material transportation", {
      exact: true,
    })
  ).toBeVisible();
});

test("Finance expense category filter works", async ({ page }) => {
  await openFinancePage(page, "Expenses");

  await expect(
    page.getByText("Cement purchase", {
      exact: true,
    })
  ).toBeVisible();

  await page.getByLabel("Filter expense category")
    .selectOption("Materials");

  await expect(
    page.getByText("Cement purchase", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText("Material transportation", {
      exact: true,
    })
  ).toHaveCount(0);
});

test("Finance expense search works", async ({ page }) => {
  await openFinancePage(page, "Expenses");

  await expect(
    page.getByText("Cement purchase", {
      exact: true,
    })
  ).toBeVisible();

  await page.getByLabel("Search expenses")
    .fill("Unknown Expense");

  await expect(
    page.getByText("Cement purchase", {
      exact: true,
    })
  ).toHaveCount(0);

  await expect(
    page.getByText("Material transportation", {
      exact: true,
    })
  ).toHaveCount(0);
});

test("Finance expense API error is displayed", async ({ page }) => {
  await openFinancePage(page, "Expenses", true);

  const form = await fillExpenseTestForm(page);

  await form.getByRole("button", {
    name: "Add Expense",
    exact: true,
  }).click();

  await expect(
    page.getByText("Unable to add expense.", {
      exact: true,
    })
  ).toBeVisible();

  await expect(form).toBeVisible();
});


const reportProjects = [
  {
    id: 1,
    name: "Residential Building",
    location: "Hyderabad",
    estimated_budget: 5000000,
    status: "Active",
  },
  {
    id: 2,
    name: "Commercial Building",
    location: "Kurnool",
    estimated_budget: 2000000,
    status: "Active",
  },
];

const reportSummary = {
  project_id: 1,
  project_name: "Residential Building",
  estimated_budget: 5000000,
  total_project_cost: 2500000,
  remaining_budget: 2500000,
  total_expenses: 2000000,
  total_labour_cost: 500000,
  total_labour_paid: 400000,
  total_labour_pending: 100000,
  total_boq_estimate: 3000000,
  total_contract_value: 1500000,
  budget_utilization_percentage: 50,
  budget_status: "Within Budget",
};

const managementRoles = [
  { id: 1, name: "Admin" },
  { id: 2, name: "Project Manager" },
  { id: 3, name: "Site Engineer" },
  { id: 4, name: "Labour Manager" },
  { id: 5, name: "Contractor" },
];

const managementUsers = [
  {
    ...adminUser,
    phone: "9876543210",
    created_at: "2026-12-01",
  },
  {
    id: 2,
    full_name: "Test Contractor",
    email: "contractor@example.com",
    phone: "9876543211",
    role_id: 5,
    is_active: true,
    created_at: "2026-12-01",
  },
  {
    id: 3,
    full_name: "Test Engineer",
    email: "engineer@example.com",
    phone: "9876543212",
    role_id: 3,
    is_active: false,
    created_at: "2026-12-01",
  },
  {
    id: 4,
    full_name: "Second Administrator",
    email: "secondadmin@example.com",
    phone: "9876543213",
    role_id: 1,
    is_active: true,
    created_at: "2026-12-01",
  },
];

async function mockManagementAPI(
  page,
  options = {}
) {
  let users = managementUsers.map(
    (user) => ({ ...user })
  );

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/(projects|users)(\/|\?|$)/,
    async (route) => {
      const request = route.request();
      const method = request.method();

      const path = new URL(request.url())
        .pathname.replace(/\/$/, "");

      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods":
          "GET, PATCH, OPTIONS",
      };

      const respond = (data, status = 200) =>
        route.fulfill({ status, headers, json: data });

      if (method === "OPTIONS") {
        return route.fulfill({
          status: 204,
          headers,
        });
      }

      if (path === "/projects") {
        return respond(
          options.emptyProjects ? [] : reportProjects
        );
      }

      if (
        path.startsWith("/projects/") &&
        path.endsWith("/financial-summary")
      ) {
        if (options.reportError) {
          return respond(
            { detail: "Unable to load financial report." },
            500
          );
        }

        const id = Number(path.split("/")[2]);

        if (id === 2) {
          return respond({
            ...reportSummary,
            project_id: 2,
            project_name: "Commercial Building",
            estimated_budget: 2000000,
            total_project_cost: 1800000,
            remaining_budget: 200000,
            total_expenses: 1500000,
            total_labour_cost: 300000,
            total_labour_paid: 250000,
            total_labour_pending: 50000,
            total_boq_estimate: 1600000,
            total_contract_value: 1000000,
            budget_utilization_percentage: 90,
            budget_status: "Near Budget Limit",
          });
        }

        return respond(reportSummary);
      }

      if (path === "/users/roles") {
        return respond(managementRoles);
      }

      if (path === "/users") {
        if (options.usersError) {
          return respond(
            { detail: "Unable to load user records." },
            500
          );
        }

        return respond(users);
      }

      if (
        path.startsWith("/users/") &&
        method === "PATCH"
      ) {
        const id = Number(path.split("/")[2]);

        const user = users.find(
          (item) => item.id === id
        );

        if (!user) {
          return respond(
            { detail: "User not found." },
            404
          );
        }

        if (user.role_id === 1) {
          return respond(
            { detail: "Admin accounts are protected." },
            403
          );
        }

        if (options.updateError) {
          return respond(
            { detail: "Unable to update user." },
            400
          );
        }

        const data = request.postDataJSON();

        if (path.endsWith("/role")) {
          user.role_id = Number(data.role_id);
          return respond(user);
        }

        if (path.endsWith("/status")) {
          user.is_active = data.is_active;
          return respond(user);
        }
      }

      return respond(
        { detail: "Unmocked endpoint: " + path },
        501
      );
    }
  );
}

async function openManagementPage(
  page,
  name,
  options = {}
) {
  await loginAsAdmin(page);

  await mockManagementAPI(page, options);

  await page.getByRole("navigation")
    .getByRole("link", {
      name,
      exact: true,
    }).click();
}

function managementUserRow(page, email) {
  return page.getByRole("row").filter({
    has: page.getByText(email, {
      exact: true,
    }),
  });
}

// FINANCIAL REPORT TESTS

test("Management financial report is displayed", async ({ page }) => {
  await openManagementPage(page, "Reports");

  await expect(
    page.getByRole("heading", {
      name: "Residential Building",
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText("Estimated Budget", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText("Total Project Cost", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText("Remaining Budget", {
      exact: true,
    })
  ).toBeVisible();
});

test("Management financial report amounts are displayed correctly", async ({ page }) => {
  await openManagementPage(page, "Reports");

  await expect(
    page.getByRole("heading", {
      name: "Residential Building",
      exact: true,
    })
  ).toBeVisible();

  const budgetCard = page
    .getByText("Estimated Budget", { exact: true })
    .locator("..");

  await expect(
    budgetCard.getByRole("heading")
  ).toContainText("50,00,000");

  const expenseCard = page
    .getByText("Total Expenses", { exact: true })
    .locator("..");

  await expect(
    expenseCard.getByRole("heading")
  ).toContainText("20,00,000");
});

test("Management budget utilization is displayed", async ({ page }) => {
  await openManagementPage(page, "Reports");

  await expect(
    page.getByText("50.00%", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText("Budget Status: Within Budget")
  ).toBeVisible();
});

test("Management financial report project selection works", async ({ page }) => {
  await openManagementPage(page, "Reports");

  await expect(
    page.getByRole("heading", {
      name: "Residential Building",
      exact: true,
    })
  ).toBeVisible();

  await page.getByRole("combobox")
    .selectOption("2");

  await expect(
    page.getByRole("heading", {
      name: "Commercial Building",
      exact: true,
    })
  ).toBeVisible();

  await expect(
    page.getByText("90.00%", {
      exact: true,
    })
  ).toBeVisible();
});

test("Management financial report refresh works", async ({ page }) => {
  await openManagementPage(page, "Reports");

  await expect(
    page.getByRole("heading", {
      name: "Residential Building",
      exact: true,
    })
  ).toBeVisible();

  const requestPromise = page.waitForRequest(
    (request) =>
      request.method() === "GET" &&
      request.url().includes(
        "/projects/1/financial-summary"
      )
  );

  await page.getByRole("button", {
    name: "Refresh",
    exact: true,
  }).click();

  await requestPromise;

  await expect(
    page.getByText("50.00%", {
      exact: true,
    })
  ).toBeVisible();
});

test("Management financial report print works", async ({ page }) => {
  await openManagementPage(page, "Reports");

  await expect(
    page.getByRole("heading", {
      name: "Residential Building",
      exact: true,
    })
  ).toBeVisible();

  await page.evaluate(() => {
    window.__reportPrinted = false;

    window.print = () => {
      window.__reportPrinted = true;
    };
  });

  await page.getByRole("button", {
    name: "Print Report",
    exact: true,
  }).click();

  expect(
    await page.evaluate(
      () => window.__reportPrinted
    )
  ).toBe(true);
});

test("Management empty financial report state works", async ({ page }) => {
  await openManagementPage(page, "Reports", {
    emptyProjects: true,
  });

  await expect(
    page.getByText(
      "Select an existing project to view its report."
    )
  ).toBeVisible();

  await expect(
    page.getByRole("button", {
      name: "Print Report",
      exact: true,
    })
  ).toBeDisabled();
});

test("Management financial report API error is displayed", async ({ page }) => {
  await openManagementPage(page, "Reports", {
    reportError: true,
  });

  await expect(
    page.getByText(
      "Unable to load financial report.",
      { exact: true }
    )
  ).toBeVisible();
});

// USER MANAGEMENT TESTS

test("Management user records are displayed", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  await expect(
    managementUserRow(
      page,
      "contractor@example.com"
    )
  ).toBeVisible();

  await expect(
    managementUserRow(
      page,
      "engineer@example.com"
    )
  ).toBeVisible();
});

test("Management user search works", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  await expect(
    managementUserRow(
      page,
      "contractor@example.com"
    )
  ).toBeVisible();

  await page.getByLabel("Search users")
    .fill("Test Engineer");

  await expect(
    managementUserRow(
      page,
      "engineer@example.com"
    )
  ).toBeVisible();

  await expect(
    managementUserRow(
      page,
      "contractor@example.com"
    )
  ).toHaveCount(0);
});

test("Management user role filter works", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  await expect(
    managementUserRow(
      page,
      "contractor@example.com"
    )
  ).toBeVisible();

  await page.getByLabel("Filter users by role")
    .selectOption("5");

  await expect(
    managementUserRow(
      page,
      "contractor@example.com"
    )
  ).toBeVisible();

  await expect(
    managementUserRow(
      page,
      "engineer@example.com"
    )
  ).toHaveCount(0);
});

test("Management user account status filter works", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  await expect(
    managementUserRow(
      page,
      "engineer@example.com"
    )
  ).toBeVisible();

  await page.getByLabel("Filter account status")
    .selectOption("inactive");

  await expect(
    managementUserRow(
      page,
      "engineer@example.com"
    )
  ).toBeVisible();

  await expect(
    managementUserRow(
      page,
      "contractor@example.com"
    )
  ).toHaveCount(0);
});

test("Management admin can change user role", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  const row = managementUserRow(
    page,
    "contractor@example.com"
  );

  await row.getByRole("button", {
    name: "Change Role",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.getByLabel("Select New Role")
    .selectOption("2");

  const requestPromise = page.waitForRequest(
    (request) =>
      request.method() === "PATCH" &&
      request.url().endsWith("/users/2/role")
  );

  page.once("dialog", (dialog) =>
    dialog.accept()
  );

  await form.getByRole("button", {
    name: "Update Role",
    exact: true,
  }).click();

  await expect(
    page.getByText(
      "User role updated successfully."
    )
  ).toBeVisible();

  const request = await requestPromise;

  expect(
    request.postDataJSON().role_id
  ).toBe(2);

  await expect(
    row.getByText("Project Manager", {
      exact: true,
    })
  ).toBeVisible();
});

test("Management unchanged role cannot be submitted", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  await managementUserRow(
    page,
    "contractor@example.com"
  ).getByRole("button", {
    name: "Change Role",
    exact: true,
  }).click();

  await expect(
    page.getByRole("dialog")
      .getByRole("button", {
        name: "Update Role",
        exact: true,
      })
  ).toBeDisabled();
});

test("Management admin can deactivate user", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  const row = managementUserRow(
    page,
    "contractor@example.com"
  );

  page.once("dialog", (dialog) =>
    dialog.accept()
  );

  await row.getByRole("button", {
    name: "Deactivate",
    exact: true,
  }).click();

  await expect(
    page.getByText(
      "User deactivated successfully."
    )
  ).toBeVisible();

  await expect(
    row.getByText("Inactive", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    row.getByRole("button", {
      name: "Activate",
      exact: true,
    })
  ).toBeVisible();
});

test("Management admin can activate user", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  const row = managementUserRow(
    page,
    "engineer@example.com"
  );

  page.once("dialog", (dialog) =>
    dialog.accept()
  );

  await row.getByRole("button", {
    name: "Activate",
    exact: true,
  }).click();

  await expect(
    page.getByText(
      "User activated successfully."
    )
  ).toBeVisible();

  await expect(
    row.getByText("Active", {
      exact: true,
    })
  ).toBeVisible();
});

test("Management current admin account is protected", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  const row = managementUserRow(
    page,
    adminUser.email
  );

  await expect(
    row.getByText("Protected", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    row.getByRole("button", {
      name: "Change Role",
      exact: true,
    })
  ).toHaveCount(0);

  await expect(
    row.getByRole("button", {
      name: "Deactivate",
      exact: true,
    })
  ).toHaveCount(0);
});

test("Management other admin accounts are protected", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management"
  );

  const row = managementUserRow(
    page,
    "secondadmin@example.com"
  );

  await expect(
    row.getByText("Protected", {
      exact: true,
    })
  ).toBeVisible();

  await expect(
    row.getByRole("button", {
      name: "Change Role",
      exact: true,
    })
  ).toHaveCount(0);

  await expect(
    row.getByRole("button", {
      name: "Deactivate",
      exact: true,
    })
  ).toHaveCount(0);
});

test("Management user loading error is displayed", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management",
    { usersError: true }
  );

  await expect(
    page.getByRole("alert").filter({
      hasText: "Unable to load user records.",
    })
  ).toBeVisible();

  await expect(
    page.getByRole("button", {
      name: "Try Again",
      exact: true,
    })
  ).toBeVisible();
});

test("Management user role update error is displayed", async ({ page }) => {
  await openManagementPage(
    page,
    "User Management",
    { updateError: true }
  );

  await managementUserRow(
    page,
    "contractor@example.com"
  ).getByRole("button", {
    name: "Change Role",
    exact: true,
  }).click();

  const form = page.getByRole("dialog");

  await form.getByLabel("Select New Role")
    .selectOption("2");

  page.once("dialog", (dialog) =>
    dialog.accept()
  );

  await form.getByRole("button", {
    name: "Update Role",
    exact: true,
  }).click();

  await expect(
    form.getByRole("alert").filter({
      hasText: "Unable to update user.",
    })
  ).toBeVisible();

  await expect(form).toBeVisible();
});

const permissionRoles = [
  { id: 1, name: "Admin" },
  { id: 2, name: "Project Manager" },
  { id: 3, name: "Site Engineer" },
  { id: 4, name: "Labour Manager" },
  { id: 5, name: "Contractor" },
];

const allPermissionRoles = permissionRoles.map(
  (role) => role.name
);

const permissionPages = [
  {
    name: "Dashboard",
    path: "/dashboard",
    roles: allPermissionRoles,
  },
  {
    name: "Projects",
    path: "/projects",
    roles: allPermissionRoles,
  },
  {
    name: "Labourers",
    path: "/labourers",
    roles: [
      "Admin",
      "Project Manager",
      "Site Engineer",
      "Labour Manager",
    ],
  },
  {
    name: "Attendance",
    path: "/attendance",
    roles: [
      "Admin",
      "Project Manager",
      "Site Engineer",
      "Labour Manager",
    ],
  },
  {
    name: "Payments",
    path: "/payments",
    roles: [
      "Admin",
      "Project Manager",
      "Labour Manager",
    ],
  },
  {
    name: "Contractors",
    path: "/contractors",
    roles: ["Admin", "Project Manager"],
  },
  {
    name: "Tenders",
    path: "/tenders",
    roles: [
      "Admin",
      "Project Manager",
      "Site Engineer",
      "Contractor",
    ],
  },
  {
    name: "Tender Applications",
    path: "/tender-applications",
    roles: ["Admin", "Project Manager"],
  },
  {
    name: "Contracts",
    path: "/contracts",
    roles: ["Admin", "Project Manager"],
  },
  {
    name: "BOQ",
    path: "/boq",
    roles: [
      "Admin",
      "Project Manager",
      "Site Engineer",
    ],
  },
  {
    name: "Expenses",
    path: "/expenses",
    roles: [
      "Admin",
      "Project Manager",
      "Site Engineer",
    ],
  },
  {
    name: "Reports",
    path: "/reports",
    roles: ["Admin", "Project Manager"],
  },
  {
    name: "User Management",
    path: "/users",
    roles: ["Admin"],
  },
];

async function mockPermissionAPI(page, role) {
  const user = {
    id: role.id,
    full_name: `Test ${role.name}`,
    email: `role${role.id}@example.com`,
    role: role.name,
    role_id: role.id,
    is_active: true,
  };

  // Reuse the existing mock for module data.

  await mockAdminAPI(page);

  // Override authentication with the selected role.

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/auth\/(login|me)(\/|\?|$)/,
    async (route) => {
      const request = route.request();

      const path = new URL(request.url())
        .pathname.replace(/\/$/, "");

      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods":
          "GET, POST, OPTIONS",
      };

      if (request.method() === "OPTIONS") {
        return route.fulfill({
          status: 204,
          headers,
        });
      }

      if (path === "/auth/login") {
        return route.fulfill({
          status: 200,
          headers,
          json: {
            access_token: `mock-role-${role.id}-token`,
            token_type: "bearer",
            user: {
              id: user.id,
              full_name: user.full_name,
              email: user.email,
              role: user.role,
            },
          },
        });
      }

      if (path === "/auth/me") {
        return route.fulfill({
          status: 200,
          headers,
          json: {
            id: user.id,
            full_name: user.full_name,
            email: user.email,
            role_id: user.role_id,
            is_active: user.is_active,
          },
        });
      }

      return route.fulfill({
        status: 404,
        headers,
        json: {
          detail: "Unknown authentication endpoint.",
        },
      });
    }
  );

  return user;
}

async function loginAsPermissionRole(page, role) {
  const user = await mockPermissionAPI(page, role);

  await page.goto("/login");

  await page.locator('input[type="email"]')
    .fill(user.email);

  await page.locator('input[type="password"]')
    .fill("TestPassword123");

  await page.locator('button[type="submit"]')
    .click();

  await expect(page).toHaveURL(/\/dashboard$/);

  await expect(
    page.getByRole("navigation")
  ).toBeVisible();

  const storedUser = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem("user"))
  );

  expect(storedUser.role).toBe(role.name);
  expect(storedUser.role_id).toBe(role.id);
}

// ==========================================
// SIDEBAR PERMISSION TESTS
// ==========================================

for (const role of permissionRoles) {
  test(
    `RBAC ${role.name} sidebar permissions`,
    async ({ page }) => {
      await loginAsPermissionRole(page, role);

      const navigation = page.getByRole("navigation");

      for (const module of permissionPages) {
        const link = navigation.getByRole("link", {
          name: module.name,
          exact: true,
        });

        if (module.roles.includes(role.name)) {
          await expect(link).toBeVisible();
        } else {
          await expect(link).toHaveCount(0);
        }
      }
    }
  );
}

// ==========================================
// DIRECT URL ACCESS TESTS
// ==========================================

for (const role of permissionRoles) {
  for (const module of permissionPages) {
    const allowed = module.roles.includes(role.name);

    test(
      `RBAC ${role.name} ${
        allowed ? "can access" : "cannot access"
      } ${module.name}`,
      async ({ page }) => {
        await loginAsPermissionRole(page, role);

        await page.goto(module.path);

        if (allowed) {
          await expect(page).toHaveURL(
            new RegExp(`${module.path}$`)
          );

          await expect(
            page.getByRole("navigation")
          ).toBeVisible();

          await expect(
            page.getByRole("heading", {
              name: "Access Denied",
              exact: true,
            })
          ).toHaveCount(0);
        } else {
          await expect(page).toHaveURL(
            /\/unauthorized$/
          );

          await expect(
            page.getByRole("heading", {
              name: "403",
              exact: true,
            })
          ).toBeVisible();

          await expect(
            page.getByRole("heading", {
              name: "Access Denied",
              exact: true,
            })
          ).toBeVisible();
        }
      }
    );
  }
}

// ==========================================
// RESTRICTED PAGE RECOVERY
// ==========================================

test("RBAC contractor can return from access denied", async ({ page }) => {
  const role = permissionRoles.find(
    (item) => item.name === "Contractor"
  );

  await loginAsPermissionRole(page, role);

  await page.goto("/users");

  await expect(page).toHaveURL(
    /\/unauthorized$/
  );

  await page.getByRole("link", {
    name: "Back to Dashboard",
    exact: true,
  }).click();

  await expect(page).toHaveURL(
    /\/dashboard$/
  );
});

// ==========================================
// SESSION SECURITY TESTS
// ==========================================

test("RBAC deactivated account session is rejected", async ({ page }) => {
  const role = permissionRoles.find(
    (item) => item.name === "Contractor"
  );

  await loginAsPermissionRole(page, role);

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/auth\/me\/?$/,
    async (route) => {
      await route.fulfill({
        status: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "*",
        },
        json: {
          id: role.id,
          full_name: "Test Contractor",
          email: `role${role.id}@example.com`,
          role_id: role.id,
          is_active: false,
        },
      });
    }
  );

  await page.reload();

  await expect(page).toHaveURL(/\/login$/);

  expect(
    await page.evaluate(() =>
      sessionStorage.getItem("access_token")
    )
  ).toBeNull();
});

test("RBAC changed user role invalidates old session", async ({ page }) => {
  const role = permissionRoles.find(
    (item) => item.name === "Project Manager"
  );

  await loginAsPermissionRole(page, role);

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/auth\/me\/?$/,
    async (route) => {
      await route.fulfill({
        status: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "*",
        },
        json: {
          id: role.id,
          full_name: "Test Project Manager",
          email: `role${role.id}@example.com`,
          role_id: 5,
          is_active: true,
        },
      });
    }
  );

  await page.reload();

  await expect(page).toHaveURL(/\/login$/);

  expect(
    await page.evaluate(() =>
      sessionStorage.getItem("access_token")
    )
  ).toBeNull();
});

test("RBAC invalid token clears user session", async ({ page }) => {
  const role = permissionRoles.find(
    (item) => item.name === "Admin"
  );

  await loginAsPermissionRole(page, role);

  await page.route(
    /http:\/\/127\.0\.0\.1:8000\/auth\/me\/?$/,
    async (route) => {
      await route.fulfill({
        status: 401,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "*",
        },
        json: {
          detail: "Invalid or expired token.",
        },
      });
    }
  );

  await page.reload();

  await expect(page).toHaveURL(/\/login$/);

  const session = await page.evaluate(() => ({
    token: sessionStorage.getItem("access_token"),
    user: sessionStorage.getItem("user"),
  }));

  expect(session.token).toBeNull();
  expect(session.user).toBeNull();
});

const responsiveScreens = [
  {
    name: "Small Mobile",
    width: 320,
    height: 568,
  },
  {
    name: "Android Mobile",
    width: 360,
    height: 800,
  },
  {
    name: "iPhone",
    width: 390,
    height: 844,
  },
  {
    name: "Tablet",
    width: 768,
    height: 1024,
  },
  {
    name: "Laptop",
    width: 1366,
    height: 768,
  },
  {
    name: "Desktop",
    width: 1920,
    height: 1080,
  },
];

async function setResponsiveScreen(page, screen) {
  await page.setViewportSize({
    width: screen.width,
    height: screen.height,
  });
}

async function expectNoHorizontalOverflow(page) {
  await expect.poll(
    async () => {
      return await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth
        );
      });
    },
    {
      message: "Page should not have horizontal overflow",
      timeout: 5000,
    }
  ).toBeLessThanOrEqual(2);
}

async function expectElementInsideScreen(page, locator) {
  await expect(locator).toBeVisible();

  await locator.scrollIntoViewIfNeeded();

  const bounds = await locator.boundingBox();
  const viewport = page.viewportSize();

  expect(bounds).not.toBeNull();

  expect(bounds.x).toBeGreaterThanOrEqual(-2);

  expect(
    bounds.x + bounds.width
  ).toBeLessThanOrEqual(viewport.width + 2);
}

async function expectResponsiveSidebarClosed(page) {
  await expect.poll(async () => {
    const bounds = await page.locator("aside").boundingBox();

    return bounds ? bounds.x + bounds.width : 0;
  }).toBeLessThanOrEqual(2);
}

async function expectResponsiveSidebarOpen(page) {
  await expect.poll(async () => {
    const bounds = await page.locator("aside").boundingBox();

    return bounds ? Math.abs(bounds.x) : 9999;
  }).toBeLessThanOrEqual(2);
}

// ==========================================
// LOGIN PAGE RESPONSIVENESS
// ==========================================

for (const screen of responsiveScreens) {
  test(
    `Responsive ${screen.name} login page`,
    async ({ page }) => {
      await setResponsiveScreen(page, screen);

      await page.goto("/login");

      await expectElementInsideScreen(
        page,
        page.locator('input[type="email"]')
      );

      await expectElementInsideScreen(
        page,
        page.locator('input[type="password"]')
      );

      await expectElementInsideScreen(
        page,
        page.locator('button[type="submit"]')
      );

      await expectNoHorizontalOverflow(page);
    }
  );
}

// ==========================================
// REGISTRATION PAGE RESPONSIVENESS
// ==========================================

for (const screen of responsiveScreens) {
  test(
    `Responsive ${screen.name} registration page`,
    async ({ page }) => {
      await setResponsiveScreen(page, screen);

      await page.goto("/register");

      await expectElementInsideScreen(
        page,
        page.locator('input[type="email"]')
      );

      await expectElementInsideScreen(
        page,
        page.locator('input[type="password"]').first()
      );

      await expectElementInsideScreen(
        page,
        page.locator('button[type="submit"]')
      );

      await expectNoHorizontalOverflow(page);
    }
  );
}

// ==========================================
// DASHBOARD RESPONSIVENESS
// ==========================================

for (const screen of responsiveScreens) {
  test(
    `Responsive ${screen.name} dashboard layout`,
    async ({ page }) => {
      await setResponsiveScreen(page, screen);

      await loginAsAdmin(page);

      await expect(
        page.getByRole("heading", {
          name: "Dashboard Overview",
          exact: true,
        })
      ).toBeVisible();

      await expectNoHorizontalOverflow(page);
    }
  );
}

// ==========================================
// MOBILE SIDEBAR TESTS
// ==========================================

const responsiveMobileScreens = responsiveScreens.filter(
  (screen) => screen.width < 1024
);

for (const screen of responsiveMobileScreens) {
  test(
    `Responsive ${screen.name} sidebar opens and closes`,
    async ({ page }) => {
      await setResponsiveScreen(page, screen);

      await loginAsAdmin(page);

      const openButton = page.getByRole("button", {
        name: "Open sidebar",
        exact: true,
      });

      await expect(openButton).toBeVisible();

      await expectResponsiveSidebarClosed(page);

      await openButton.click();

      await expectResponsiveSidebarOpen(page);

      await expect(
        page.getByRole("navigation")
          .getByRole("link", {
            name: "Projects",
            exact: true,
          })
      ).toBeInViewport();

      await page.getByRole("button", {
        name: "Close sidebar",
        exact: true,
      }).click();

      await expectResponsiveSidebarClosed(page);
    }
  );
}

// ==========================================
// MOBILE NAVIGATION TESTS
// ==========================================

for (const screen of responsiveMobileScreens) {
  test(
    `Responsive ${screen.name} sidebar navigation works`,
    async ({ page }) => {
      await setResponsiveScreen(page, screen);

      await loginAsAdmin(page);

      await page.getByRole("button", {
        name: "Open sidebar",
        exact: true,
      }).click();

      await expectResponsiveSidebarOpen(page);

      await page.getByRole("navigation")
        .getByRole("link", {
          name: "Projects",
          exact: true,
        }).click();

      await expect(page).toHaveURL(/\/projects$/);

      await expect(
        page.getByRole("heading", {
          name: "Projects",
          exact: true,
        })
      ).toBeVisible();

      await expectResponsiveSidebarClosed(page);

      await expectNoHorizontalOverflow(page);
    }
  );
}

// ==========================================
// DESKTOP SIDEBAR TESTS
// ==========================================

const responsiveDesktopScreens = responsiveScreens.filter(
  (screen) => screen.width >= 1024
);

for (const screen of responsiveDesktopScreens) {
  test(
    `Responsive ${screen.name} desktop sidebar is visible`,
    async ({ page }) => {
      await setResponsiveScreen(page, screen);

      await loginAsAdmin(page);

      await expectResponsiveSidebarOpen(page);

      await expect(
        page.getByRole("navigation")
      ).toBeVisible();

      await expect(
        page.getByRole("button", {
          name: "Open sidebar",
          exact: true,
        })
      ).toBeHidden();

      await expect(
        page.getByRole("button", {
          name: "Close sidebar",
          exact: true,
        })
      ).toBeHidden();
    }
  );
}

// ==========================================
// ALL MODULES MOBILE LAYOUT TESTS
// ==========================================

for (const [name, path, heading] of adminPages) {
  test(
    `Responsive mobile ${name} page layout`,
    async ({ page }) => {
      await page.setViewportSize({
        width: 390,
        height: 844,
      });

      await loginAsAdmin(page);

      await page.goto(path);

      await expect(
        page.getByRole("heading", {
          name: heading,
          exact: true,
        })
      ).toBeVisible();

      await expectNoHorizontalOverflow(page);

      await expect(
        page.getByRole("button", {
          name: "Open sidebar",
          exact: true,
        })
      ).toBeVisible();
    }
  );
}

// ==========================================
// MOBILE PROJECT FORM TESTS
// ==========================================

for (const screen of responsiveMobileScreens) {
  test(
    `Responsive ${screen.name} project form accessibility`,
    async ({ page }) => {
      await setResponsiveScreen(page, screen);

      await loginAsAdmin(page);

      await page.goto("/projects");

      await page.getByRole("button", {
        name: "New Project",
        exact: true,
      }).click();

      const form = page.getByRole("dialog");

      await expect(form).toBeVisible();

      await expectElementInsideScreen(
        page,
        form.locator('[name="name"]')
      );

      await expectElementInsideScreen(
        page,
        form.locator('[name="location"]')
      );

      await expectElementInsideScreen(
        page,
        form.locator('[name="estimated_budget"]')
      );

      await expectElementInsideScreen(
        page,
        form.locator('button[type="submit"]')
      );

      await expectNoHorizontalOverflow(page);
    }
  );
}

// ==========================================
// SCREEN RESIZE TEST
// ==========================================

test("Responsive desktop to mobile resize works", async ({ page }) => {
  await page.setViewportSize({
    width: 1920,
    height: 1080,
  });

  await loginAsAdmin(page);

  await expectResponsiveSidebarOpen(page);

  await page.setViewportSize({
    width: 390,
    height: 844,
  });

  await expectResponsiveSidebarClosed(page);

  await expect(
    page.getByRole("button", {
      name: "Open sidebar",
      exact: true,
    })
  ).toBeVisible();

  await expectNoHorizontalOverflow(page);

  await page.setViewportSize({
    width: 1920,
    height: 1080,
  });

  await expectResponsiveSidebarOpen(page);

  await expectNoHorizontalOverflow(page);
});
