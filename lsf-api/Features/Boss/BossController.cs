using LsfApi.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LsfApi.Features.Boss;

[ApiController]
[Authorize]
[Route("api/modules/{id:int}/boss")]
public class BossController(BossService bossService) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(int id)
    {
        var result = await bossService.GetAsync(User.GetUserIdOrNull()!.Value, id);
        return result.IsSuccess ? Ok(result.Value) : NotFound();
    }

    [HttpPost("complete")]
    public async Task<IActionResult> Complete(int id, [FromBody] BossCompleteRequest req)
    {
        var result = await bossService.CompleteAsync(User.GetUserIdOrNull()!.Value, id, req.CorrectCount, req.WrongCount);
        if (result.IsSuccess) return Ok(result.Value);
        return result.Error == Error.Forbidden ? Forbid() : NotFound();
    }
}
