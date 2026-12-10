# Torvex Lab tutorial revision notes

This revision expands the three existing tutorials with explicit governing equations, assumptions, boundary conditions, numerical-method settings, convergence guidance, reference-data interpretation and limitations. The existing workflow, solver settings and reference-run values were retained unless a wording correction was needed.

## Important verification status

- The numerical values already present in the site (iteration counts, cell counts, force coefficients, profile deviations and percentage differences) were not independently regenerated from solver output in this editorial pass. They remain descriptions of the supplied reference runs, not independently certified performance guarantees.
- The channel-flow analytical relations are stated for fully developed plane-Poiseuille flow. They must not be applied to the developing inlet region.
- The cavity comparison is explicitly tied to the centreline data of Ghia et al. (1982); local corner behaviour and grid independence require separate assessment.
- The cylinder tutorial now identifies finite-domain blockage and two-dimensional modelling as limitations, and clarifies that the Re≈47 shedding threshold is approximate and condition-dependent.
- Before publication, reproduce each reference run, archive the case files and exported monitor histories, and complete a systematic mesh-refinement study. Confirm the exact pressure-coefficient reference, force sign convention and force-per-unit-span convention in the application.

## Files

The existing site structure and application scripts are retained. Only the main page's tutorial content and this editorial note are changed.
