
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using InventorySaaS_Application.Application.Services;
using InventorySaaS_Application.Infrastructure.Data;
using InventorySaaS_Application.Domain.Entities;



var builder = WebApplication.CreateBuilder(args);

// 1) SQL Server
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(connectionString));

// 2) JWT Authentication
var jwtSettings = builder.Configuration.GetSection("Jwt");
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.MapInboundClaims = false;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings["Key"]!))
    };

    // Login endpoint token ko "AccessToken" cookie mein bhi set karta hai.
    // Agar Authorization header nahi aaya to yahan se cookie se token utha lo,
    // taake [Authorize] endpoints cookie ke sath bhi kaam karein.
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            if (string.IsNullOrEmpty(context.Token) &&
                context.Request.Cookies.TryGetValue("AccessToken", out var cookieToken))
            {
                context.Token = cookieToken;
            }
            return Task.CompletedTask;
        }
    };
});
builder.Services.AddAuthorization();

// 3) CORS (frontend se connect karne ke liye)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins("http://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); // cookie ko cross-origin bhejne/receive karne ke liye zaroori
    });
});

// 4) App Services (DI)
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();

// Auth
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IJwtService, JwtService>();

// Catalog / Warehouse / Inventory / Customers / Suppliers / Sales Orders / Purchase Orders / Invoices / Payments / Audit Logs
builder.Services.AddScoped<CategoryService>();
builder.Services.AddScoped<ProductService>();
builder.Services.AddScoped<BrandService>();
builder.Services.AddScoped<TaxService>();
builder.Services.AddScoped<ProductVariantService>();
builder.Services.AddScoped<WarehouseService>();
builder.Services.AddScoped<InventoryService>();
builder.Services.AddScoped<StockTransferService>();
builder.Services.AddScoped<CustomerService>();
builder.Services.AddScoped<SupplierService>();
builder.Services.AddScoped<SalesOrderService>();
builder.Services.AddScoped<SalesReturnService>();
builder.Services.AddScoped<AuditLogService>();
builder.Services.AddScoped<PurchaseOrderService>();
builder.Services.AddScoped<InvoiceService>();
builder.Services.AddScoped<PaymentService>();
// Super Admin (cross-tenant management)
builder.Services.AddScoped<SuperAdminService>();

// 5) Controllers + Swagger
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();
// Super Admin ka ek hi account guarantee karta hai — app start hote hi check/seed hota hai
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await SeedSuperAdminAsync(db);
}
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

static async Task SeedSuperAdminAsync(AppDbContext db)
{
    var alreadyExists = await db.Users.AnyAsync(u => u.Username == "Owner");
    if (alreadyExists) return;

    var systemOrg = await db.Organizations.FirstOrDefaultAsync(o => o.Name == "System");
    if (systemOrg == null)
    {
        systemOrg = new Organization
        {
            Name = "System",
            Currency = "PKR",
            Status = "Active"
        };
        db.Organizations.Add(systemOrg);
        await db.SaveChangesAsync();
    }

    var superAdminRole = await db.Roles.FirstOrDefaultAsync(r => r.Name == "Super Admin");
    if (superAdminRole == null) return; // roles seed nahi hui abhi tak, kuch nahi kar sakte

    var owner = new User
    {
        TenantId = systemOrg.OrganizationId,
        FullName = "Owner",
        Username = "Owner",
        Email = "owner@system.local",
        PasswordHash = BCrypt.Net.BCrypt.HashPassword("ChangeThisPassword123!"),
        Status = "Active"
    };
    db.Users.Add(owner);
    await db.SaveChangesAsync();

    db.UserRoles.Add(new UserRole
    {
        TenantId = systemOrg.OrganizationId,
        UserId = owner.UserId,
        RoleId = superAdminRole.RoleId
    });
    await db.SaveChangesAsync();
}