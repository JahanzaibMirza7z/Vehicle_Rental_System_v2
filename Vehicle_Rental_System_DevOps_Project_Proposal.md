# DevOps Project Proposal

## Project Title

**Design and Implementation of an Automated CI/CD Pipeline for a Vehicle
Rental System Using GitHub Actions, Docker, and AWS**

## 1. Introduction

Modern software development requires applications to be delivered
reliably, consistently, and quickly. Manual building, testing, and
deployment can be time-consuming and may introduce human errors. DevOps
addresses these challenges by bringing development and operations
practices together through automation, collaboration, and continuous
feedback.

This project proposes the implementation of an automated Continuous
Integration and Continuous Deployment (CI/CD) pipeline for an existing
Vehicle Rental System. The application will be used as the sample
software project, while DevOps tools and cloud services will automate
its testing, code-quality checks, containerization, and deployment.

The existing application is hosted in a GitHub repository and consists
of a React frontend, a Node.js/Express backend, and a PostgreSQL
database. The proposed pipeline will use GitHub Actions for automation,
automated testing tools for validation, SonarQube or SonarCloud for
static code analysis, Docker for containerization, Docker Hub for image
storage, and Amazon Web Services (AWS) EC2 for cloud deployment.

## 2. Problem Statement

In a traditional development workflow, developers may need to manually
install dependencies, run tests, inspect code, package the application,
configure servers, and deploy each update. This process can be
inconsistent, slow, and vulnerable to mistakes. Code changes may also
reach a deployed application without sufficient testing or quality
checks.

The Vehicle Rental System currently operates as a conventional
application. It needs an automated delivery workflow that validates
changes before deployment and provides a repeatable way to release
updated versions. This project will address that need by designing and
implementing a CI/CD pipeline that automates the major stages from
source-code updates to cloud deployment.

## 3. Project Aim

The main aim is to design, implement, and demonstrate a fully automated
CI/CD pipeline for the Vehicle Rental System, incorporating automated
testing, static code analysis, Docker-based containerization, and
deployment to a cloud environment.

## 4. Project Objectives

The objectives are to:

1.  Review and prepare the existing Vehicle Rental System for automated
    build and deployment.
2.  Manage application source code and development changes through Git
    and GitHub.
3.  Configure GitHub Actions to trigger pipeline workflows on selected
    repository events.
4.  Install dependencies and build the frontend and backend as part of
    the pipeline.
5.  Configure automated tests for relevant frontend and backend
    functionality.
6.  Integrate SonarQube or SonarCloud to identify code-quality issues
    and potential vulnerabilities.
7.  Containerize the frontend, backend, and database services using
    Docker and Docker Compose.
8.  Build and publish versioned Docker images to Docker Hub.
9.  Provision an AWS EC2 environment and deploy the application using
    Docker Compose.
10. Verify deployment and document pipeline results, failures, and
    recovery procedures.

## 5. Scope of the Project

### 5.1 Included Scope

The project will include:

-   Use of the existing Vehicle Rental System as the sample application.
-   Source-code management using Git and GitHub.
-   Automated CI/CD workflows using GitHub Actions.
-   Dependency installation and application build checks.
-   Automated frontend and backend testing, based on the application's
    testable functionality.
-   Static code analysis using SonarQube or SonarCloud.
-   Dockerfiles for the application services.
-   Docker Compose configuration for coordinating application
    containers.
-   Docker image storage in Docker Hub.
-   Cloud deployment to an AWS EC2 virtual machine.
-   Environment-variable-based configuration for secrets and database
    credentials.
-   Basic deployment verification and container-health checks.
-   Project documentation and screenshots demonstrating the pipeline.

### 5.2 Out of Scope

Unless time and resources permit, the following will not be part of the
initial implementation:

-   A large-scale Kubernetes cluster.
-   Multi-region or highly available production infrastructure.
-   Advanced enterprise monitoring and centralized logging.
-   A fully managed production database migration.
-   Complex infrastructure-as-code automation.
-   Guaranteed zero-downtime deployment.

## 6. Existing Application

The project will use the following existing application:

**Repository:** https://github.com/umer212dot/Vehicle_Rental_System

The application technology stack is:

  Component             Technology
  --------------------- ------------------------
  Frontend              React.js
  Backend               Node.js and Express.js
  Database              PostgreSQL
  Source-code hosting   GitHub

The existing application will first be reviewed and run locally. Any
configuration or testing gaps that prevent reliable automation will be
addressed before the CI/CD pipeline is introduced.

## 7. Proposed Technology Stack

  -----------------------------------------------------------------------
  Tool / Technology                   Purpose
  ----------------------------------- -----------------------------------
  Git                                 Version control

  GitHub                              Source-code repository and
                                      collaboration

  GitHub Actions                      CI/CD workflow automation

  Jest / React Testing Library or     Automated application testing
  suitable existing test tools        

  SonarQube or SonarCloud             Static code analysis and
                                      code-quality reporting

  Docker                              Application containerization

  Docker Compose                      Running and coordinating multiple
                                      containers

  Docker Hub                          Storing and distributing Docker
                                      images

  AWS EC2                             Hosting the deployed application

  PostgreSQL                          Application database
  -----------------------------------------------------------------------

The final selection of test commands and analysis configuration will be
aligned with the dependencies and scripts in the repository.

## 8. Proposed System Architecture

The proposed workflow will operate as follows:

1.  A developer makes changes to the Vehicle Rental System.
2.  The developer commits and pushes the changes to GitHub.
3.  A GitHub Actions workflow is triggered by the configured event, such
    as a push or pull request.
4.  The workflow checks out the source code and installs the required
    dependencies.
5.  The frontend and backend build or validation commands are executed.
6.  Automated tests are run. If required checks fail, the workflow stops
    and reports the failure.
7.  SonarQube or SonarCloud analyzes the source code and reports
    code-quality findings.
8.  If the required CI checks pass, Docker images are built and tagged
    with an identifiable version.
9.  The images are pushed to Docker Hub.
10. The deployment workflow connects securely to the AWS EC2 instance.
11. The EC2 instance retrieves the approved images and updates the
    application containers using Docker Compose.
12. Deployment and application health are verified.

### 8.1 High-Level Architecture Diagram

``` mermaid
flowchart TD
    A[Developer makes code changes] --> B[Git commit and push]
    B --> C[GitHub Repository]
    C --> D[GitHub Actions CI Workflow]
    D --> E[Install Dependencies]
    E --> F[Build and Validate Application]
    F --> G[Run Automated Tests]
    G --> H[SonarQube / SonarCloud Analysis]
    H --> I{Required Checks Pass?}
    I -- No --> J[Report Failure to Developer]
    I -- Yes --> K[Build and Tag Docker Images]
    K --> L[Push Images to Docker Hub]
    L --> M[Deploy to AWS EC2]
    M --> N[Docker Compose Updates Containers]
    N --> O[Verify Application Health]
    O --> P[Vehicle Rental System Available Online]
```

## 9. CI/CD Pipeline Stages

### Stage 1: Source-Code Management

GitHub will host the source code. Developers will use Git branches and
pull requests to manage changes. Workflow triggers will be configured
for the selected branches and events.

### Stage 2: Build and Dependency Installation

GitHub Actions will check out the repository, install the frontend and
backend dependencies, and execute the relevant build or validation
commands. This stage will identify dependency or compilation/build
problems early.

### Stage 3: Automated Testing

Automated tests will validate selected application functionality.
Frontend tests will use the testing setup supported by the React
project. Backend tests will be added using an appropriate JavaScript
testing framework and test utilities. Tests will be designed to run
consistently in the CI environment.

### Stage 4: Static Code Analysis

SonarQube or SonarCloud will inspect the source code for bugs, code
smells, duplicated code, and security-related findings. A quality gate
may be configured to prevent deployment when defined quality conditions
are not met.

### Stage 5: Docker Image Creation

Dockerfiles will define how the frontend and backend images are built.
Docker Compose will describe how the frontend, backend, and PostgreSQL
services communicate. Database credentials and other sensitive
configuration will be supplied through environment variables or secure
secrets rather than committed to the repository.

### Stage 6: Image Registry

The pipeline will tag and push the built images to Docker Hub. Tags will
identify the version being deployed and make it possible to select a
previous image when a rollback is required.

### Stage 7: Cloud Deployment

An AWS EC2 Ubuntu instance will host the application containers. GitHub
Actions will securely initiate deployment, and Docker Compose will
update the running services using the published images. AWS
security-group rules will expose only the ports required by the
application and administration.

### Stage 8: Verification

After deployment, the workflow or a verification procedure will check
that the expected containers are running and that the application
responds. Deployment results will be recorded for project demonstration
and evaluation.

## 10. Security Considerations

Security will be considered throughout the implementation:

-   Database passwords, API keys, and deployment credentials will not be
    committed to Git.
-   GitHub Actions secrets will be used for sensitive pipeline values.
-   The application will use environment variables for
    environment-specific configuration.
-   Any credentials previously exposed in a public repository will be
    rotated.
-   The EC2 instance will allow only necessary inbound traffic.
-   SSH access will use key-based authentication and be restricted
    appropriately.
-   Docker images will use appropriate base images and avoid including
    unnecessary development files.
-   Database storage will use a persistent Docker volume, with backup
    considerations documented.

## 11. Testing and Evaluation Plan

The completed project will be evaluated using the following checks:

  -----------------------------------------------------------------------
  Test / Evaluation                   Expected Result
  ----------------------------------- -----------------------------------
  Push a valid code change            GitHub Actions starts the
                                      configured workflow

  Install dependencies and build      Required build/validation commands
                                      complete successfully

  Run automated tests                 Test results are displayed in the
                                      workflow

  Introduce a controlled test failure Pipeline reports failure and
                                      prevents later release stages

  Run code analysis                   SonarQube/SonarCloud produces an
                                      analysis report

  Build Docker images                 Frontend and backend images are
                                      created successfully

  Push images to Docker Hub           Versioned images appear in the
                                      registry

  Deploy to AWS EC2                   Application containers are updated

  Verify the deployed application     Frontend and backend are reachable
                                      and function as expected

  Restart application containers      Services restart and database data
                                      persists in its volume
  -----------------------------------------------------------------------

## 12. Expected Outcomes

At the completion of the project, the expected outcomes are:

1.  A working CI/CD pipeline integrated with the Vehicle Rental System
    GitHub repository.
2.  Automated build and test execution on configured repository events.
3.  Code-quality analysis and a report from SonarQube or SonarCloud.
4.  Dockerized frontend and backend services with a coordinated
    deployment configuration.
5.  Versioned application images stored in Docker Hub.
6.  A cloud-hosted Vehicle Rental System running on AWS EC2.
7.  A repeatable deployment process that reduces manual steps.
8.  Demonstrable pipeline success and failure scenarios.
9.  Technical documentation, architecture diagrams, and screenshots of
    the implementation.

## 13. Project Timeline

  -----------------------------------------------------------------------
  Phase                   Activities              Estimated Duration
  ----------------------- ----------------------- -----------------------
  1                       Review repository and   2--3 days
                          run the application     
                          locally                 

  2                       Prepare Git workflow    1--2 days
                          and environment         
                          configuration           

  3                       Configure frontend and  3--4 days
                          backend automated tests 

  4                       Integrate SonarQube or  2 days
                          SonarCloud              

  5                       Create Dockerfiles and  3--4 days
                          Docker Compose          
                          configuration           

  6                       Set up Docker Hub and   2--3 days
                          AWS EC2                 

  7                       Implement automated     3--4 days
                          cloud deployment        

  8                       Test, troubleshoot,     2--3 days
                          document, and prepare   
                          demonstration           
  -----------------------------------------------------------------------

*The timeline is an estimate and may change depending on the condition
of the existing application, available cloud resources, and testing
requirements.*

## 14. Risks and Mitigation

  -----------------------------------------------------------------------
  Potential Risk                      Mitigation
  ----------------------------------- -----------------------------------
  Existing application does not run   Validate and fix local
  consistently                        configuration before pipeline work

  Automated tests are missing or      Add focused tests and use
  unreliable                          repeatable test data

  Secrets are exposed in source code  Rotate exposed credentials and use
                                      secure environment variables and
                                      GitHub secrets

  Docker containers cannot            Configure Docker Compose networks
  communicate                         and service names

  Database data is lost when          Use persistent volumes and document
  containers restart                  backups

  Cloud deployment fails              Review workflow logs, container
                                      logs, and EC2 configuration

  Cloud costs increase unexpectedly   Use a small suitable instance,
                                      monitor usage, and stop or
                                      terminate resources when not needed
  -----------------------------------------------------------------------

## 15. Conclusion

This project will demonstrate how DevOps practices can improve the
delivery and maintenance of an existing software application. By
integrating GitHub Actions, automated testing, static code analysis,
Docker, Docker Hub, and AWS EC2, the Vehicle Rental System will gain a
repeatable and automated workflow from code changes to cloud deployment.

The project will provide practical experience with CI/CD automation,
software testing, code quality, containerization, cloud infrastructure,
deployment security, and troubleshooting. Its final outcome will be a
working pipeline and a cloud-deployed application that can be
demonstrated and evaluated against the project guidelines.

## 16. Project Repository

**GitHub:** https://github.com/umer212dot/Vehicle_Rental_System

------------------------------------------------------------------------

**Note:** This document is a project proposal. The tools and workflow
described are the proposed implementation; they should not be
represented as already completed until they have been configured,
tested, and demonstrated.
