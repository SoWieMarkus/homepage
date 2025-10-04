import { Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { CVService } from '../../services/cv.service';
import { SkillsComponent } from "../skills/skills.component";

@Component({
  selector: 'app-profile',
  imports: [MatIconModule, MatButtonModule, TranslatePipe, MatIconModule, MatChipsModule, SkillsComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent {

  protected readonly cvService = inject(CVService);
  protected readonly skills = computed(() => this.cvService.cv()?.profile.importantSkills ?? []);
  protected readonly name = computed(() => this.cvService.cv()?.profile.name ?? '');
  protected readonly profilePicture = computed(() => this.cvService.cv()?.profile.picture ?? '');
  protected readonly socials = computed(() => this.cvService.cv()?.profile.socials ?? {});
}
