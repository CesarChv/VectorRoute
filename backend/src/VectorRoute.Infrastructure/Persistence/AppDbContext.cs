using Microsoft.EntityFrameworkCore;
using VectorRoute.Application.Abstractions;
using VectorRoute.Domain.Entities;

namespace VectorRoute.Infrastructure.Persistence;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options), IUnitOfWork
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Place> Places => Set<Place>();
    public DbSet<RouteRequest> RouteRequests => Set<RouteRequest>();
    public DbSet<RouteWaypoint> RouteWaypoints => Set<RouteWaypoint>();
    public DbSet<RouteOption> RouteOptions => Set<RouteOption>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(b =>
        {
            b.HasKey(u => u.Id);
            b.Property(u => u.Email).IsRequired().HasMaxLength(256);
            b.HasIndex(u => u.Email).IsUnique();
            b.Property(u => u.UserName).IsRequired().HasMaxLength(64);
            b.Property(u => u.PasswordHash).IsRequired();
        });

        modelBuilder.Entity<Place>(b =>
        {
            b.HasKey(p => p.Id);
            b.Property(p => p.Name).IsRequired().HasMaxLength(128);
            b.HasIndex(p => p.Name);
        });

        modelBuilder.Entity<RouteRequest>(b =>
        {
            b.HasKey(r => r.Id);
            b.HasOne(r => r.User)
                .WithMany(u => u.RouteRequests)
                .HasForeignKey(r => r.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            b.HasMany(r => r.Waypoints)
                .WithOne(w => w.RouteRequest)
                .HasForeignKey(w => w.RouteRequestId)
                .OnDelete(DeleteBehavior.Cascade);
            b.HasMany(r => r.Options)
                .WithOne(o => o.RouteRequest)
                .HasForeignKey(o => o.RouteRequestId)
                .OnDelete(DeleteBehavior.Cascade);
            b.HasIndex(r => new { r.UserId, r.CreatedAtUtc });
        });

        modelBuilder.Entity<RouteWaypoint>(b =>
        {
            b.HasKey(w => w.Id);
            b.Property(w => w.Name).HasMaxLength(128);
        });

        modelBuilder.Entity<RouteOption>(b =>
        {
            b.HasKey(o => o.Id);
            b.Property(o => o.PathJson).IsRequired();
        });
    }
}
