import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';
import { MatChipsModule } from '@angular/material/chips';
import { Technology } from '../../models/technology';
import { Technologies } from '../../models';
import { TechnologiesComponent } from "../technologies/technologies.component";

@Component({
  selector: 'app-profile',
  imports: [MatIconModule, MatButtonModule, TranslatePipe, MatIconModule, MatChipsModule, TechnologiesComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss'
})
export class ProfileComponent {

  protected readonly birthday = signal(new Date(2000, 4, 9));
  protected readonly technologies = signal<Technology[]>([
    Technologies.Go,
    Technologies.TypeScript,
    Technologies.JavaScript,
    Technologies.NodeJS,
    Technologies.Python,
    Technologies.Java,
    Technologies.Cpp,
    Technologies.PHP,

    Technologies.Docker,
    Technologies.Kubernetes,
    Technologies.OpenStack,

    Technologies.HTML,
    Technologies.CSS,
    Technologies.SASS,
    Technologies.ThreeJS,

    Technologies.Angular,
    Technologies.React,
    Technologies.Flutter,
    Technologies.Electron,
  ])

}
