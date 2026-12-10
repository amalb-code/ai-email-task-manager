# AI Email Task Manager

![n8n](https://img.shields.io/badge/n8n-Automation-ff6d5a?style=for-the-badge&logo=n8n)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-AI-8E75B2?style=for-the-badge&logo=googlegemini)
![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?style=for-the-badge&logo=supabase)
![Gmail](https://img.shields.io/badge/Gmail-Email%20Integration-EA4335?style=for-the-badge&logo=gmail)
![JavaScript](https://img.shields.io/badge/JavaScript-Frontend-F7DF1E?style=for-the-badge&logo=javascript)

An AI-powered email task manager that uses n8n and Google Gemini to identify actionable tasks in incoming Gmail messages, stores emails and extracted tasks in Supabase, and displays them in a web dashboard.

---

## Overview

Important tasks can easily get lost in a busy inbox. Reviewing emails one by one and manually writing down every action takes time.

This project automates that process. The n8n workflow checks unread emails, prevents previously stored emails from being processed again, and uses Google Gemini to extract the actions that require attention. Email details and extracted tasks are saved in Supabase and displayed in a dashboard.

🎥 **Watch the workflow demonstration:** [Watch on YouTube](https://youtu.be/x8NlUetrNgI)

The web interface also includes sign-up and login pages, so users can access their own dashboard after signing in.

---

## Key Features

- **Automated Email Intake:** Checks Gmail for new and unread emails every minute.
- **Duplicate Detection:** Uses the Gmail message ID to check whether an email has already been stored.
- **AI-Powered Task Extraction:** Uses Google Gemini to identify actionable tasks from email content.
- **Task Details:** Extracts a title, description, category, priority, and due date when one is clearly specified.
- **Supabase Database:** Stores email information and extracted tasks in separate tables.
- **Email-to-Task Linking:** Links each extracted task to its email using `email_id`.
- **User Authentication:** Provides sign-up and login functionality through Supabase Auth.
- **Dashboard:** Displays email and task statistics, task priorities, statuses, and task details.

---

## Workflow Architecture

The workflow consists of **11 connected nodes**:

| Node | Description |
|---|---|
| `GmailTrigger` | Checks Gmail for new unread emails every minute. |
| `PrepareEmailData` | Extracts and prepares the email information for processing. |
| `Loop Over Items` | Processes emails one by one. |
| `CheckDuplicate` | Checks whether the email already exists in Supabase using its Gmail message ID. |
| `RestoreEmailData` | Restores the email information and determines whether the email is a duplicate. |
| `IsDuplicate?` | Checks whether the email is a duplicate and determines whether processing should continue. |
| `ExtractTasksWithAI` | Uses Google Gemini to extract actionable tasks from the email. |
| `ParseAndMergeTasks` | Parses the AI response and combines the extracted tasks with the email information. |
| `InsertEmails` | Saves the email information in the Supabase `emails` table. |
| `PrepareTasks` | Prepares the extracted tasks and links them to their corresponding email using `email_id`. |
| `InsertTasks` | Saves the extracted tasks in the Supabase `tasks` table. |

---

## Screenshots

### 1. Complete Workflow

The n8n workflow, from checking incoming Gmail messages to saving extracted tasks in Supabase.

![Workflow Overview](screenshots/workflow.PNG)

### 2. Supabase — Emails Table

Example email record stored in the Supabase `emails` table.

![Emails Table](screenshots/emails-table-supabase.PNG)

### 3. Supabase — Tasks Table

Example AI-extracted tasks stored in the Supabase `tasks` table and linked to their emails.

![Tasks Table](screenshots/tasks-table-supabase.PNG)

### 4. Web Dashboard

The dashboard displays email and task statistics, task status, priorities and extracted tasks.

![Dashboard — Part 1](screenshots/dashboard/dashboard-part-01.PNG)

![Dashboard — Part 2](screenshots/dashboard/dashboard-part-02.PNG)

### 5. Login Page

The login page allows registered users to access the dashboard.

![Login Page](screenshots/dashboard/login-page.PNG)

### 6. Sign-Up Page

New users can create an account before accessing the dashboard.

![Sign-Up Page](screenshots/dashboard/signup-page.PNG)

---

## Technologies Used

- **n8n** — Workflow automation
- **Gmail** — Incoming email source
- **Google Gemini** — AI-powered task extraction
- **Supabase** — Database and user authentication
- **HTML** — Web page structure
- **CSS** — Dashboard and authentication page styling
- **JavaScript** — Dashboard logic and Supabase integration

---

## Setup

### 1. Supabase Setup

1. Create a Supabase project.
2. Set up the database as shown in the screenshot below.
3. Open `dashboard/js/supabase-client.js` and replace the placeholders with your Supabase project URL and publishable key.

![Supabase Database Setup](database/supabase-database-setup.png)

### 2. Dashboard Setup

1. Open the files in the `dashboard/` folder.
2. Make sure the Supabase URL and publishable key are configured.
3. Serve the dashboard using a local web server or your preferred hosting service.
4. Create an account through the sign-up page, then sign in.

### 3. n8n Workflow Setup

The n8n workflow JSON is shared separately through Gumroad: **[View the workflow on Gumroad](https://successwayofficial.gumroad.com/l/ai-email-task-manager)**.

After importing the workflow into n8n:

1. Add your own Gmail credentials to `GmailTrigger`.
2. Add your Supabase credentials to `CheckDuplicate`, `InsertEmails`, and `InsertTasks`.
3. Add your Google Gemini API credentials to `ExtractTasksWithAI`.
4. In `PrepareEmailData`, replace `REPLACE_WITH_YOUR_SUPABASE_USER_ID` with the user ID from your Supabase project (**Authentication → Users**).
5. Check the Supabase table and field mappings in the Supabase nodes.
6. Choose a Gemini model compatible with your API key.
7. Test the workflow with sample emails before activating it.

**Important:** Do not share your API keys, passwords, or private credentials. Use your own credentials when setting up the project.

---

## Testing

The workflow was tested locally using sample emails.

The tests verified that unread emails are checked for duplicates, Gemini extracts actionable tasks, and email and task records are correctly stored in Supabase. The dashboard displays the stored information.

---

## Project Benefits

- Reduces the need to review every email manually.
- Helps keep actionable items from getting lost in the inbox.
- Identifies task priorities and clearly stated deadlines.
- Keeps emails and their related tasks organised in one database.
- Provides a central dashboard for reviewing extracted tasks.

---

## Project Status

Completed and tested locally with sample data.

> **Note:** This repository contains the web dashboard, database setup reference image, and project screenshots. The n8n workflow JSON is provided separately through the link above. Service credentials and project-specific settings must be configured before use.