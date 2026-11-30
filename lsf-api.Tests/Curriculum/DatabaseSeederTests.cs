using LsfApi.Data;
using LsfApi.Domain;
using LsfApi.Tests.Helpers;

namespace LsfApi.Tests.Curriculum;

public class DatabaseSeederTests
{
    private readonly AppDbContext _db = DbHelper.CreateDb();

    [Fact]
    public async Task CheckCurriculumFile_MissingFileAndThemedModule_Throws()
    {
        _db.Modules.Add(new Module { Title = "Alpha", Theme = "t1", IsPublished = true });
        await _db.SaveChangesAsync();

        var ex = await Assert.ThrowsAsync<InvalidOperationException>(() => DatabaseSeeder.CheckCurriculumFileAsync(_db, null));

        Assert.Contains("curriculum.json", ex.Message);
    }

    [Fact]
    public async Task CheckCurriculumFile_MissingFileAndNoThemedModule_DoesNotThrow()
    {
        _db.Modules.Add(new Module { Title = "Old", Theme = "", IsPublished = true });
        await _db.SaveChangesAsync();

        await DatabaseSeeder.CheckCurriculumFileAsync(_db, null);
    }

    [Fact]
    public async Task CheckCurriculumFile_FileFoundAndThemedModule_DoesNotThrow()
    {
        _db.Modules.Add(new Module { Title = "Alpha", Theme = "t1", IsPublished = true });
        await _db.SaveChangesAsync();

        await DatabaseSeeder.CheckCurriculumFileAsync(_db, "/some/curriculum.json");
    }
}
