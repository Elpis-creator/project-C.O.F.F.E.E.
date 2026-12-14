using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace project_coffee.Data;

public class ApplicationDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
{
    public ApplicationDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<ApplicationDbContext>();
        // Model-only EF commands need the provider, not a stored credential.
        optionsBuilder.UseNpgsql();
        return new ApplicationDbContext(optionsBuilder.Options);
    }
}